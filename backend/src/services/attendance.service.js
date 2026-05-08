const dayjs = require('dayjs');
const utc = require('dayjs/plugin/utc');
const timezone = require('dayjs/plugin/timezone');
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.tz.setDefault('Asia/Kolkata');

const { query, transaction } = require('../config/db');
const { env } = require('../config/env');
const { writeAudit } = require('./audit.service');
const { today } = require('../utils/dates');
const { sendNotification, NotificationTypes } = require('./notification.service');

const attendanceSelect = `
  a.id,
  a.employee_id AS employeeId,
  e.emp_id AS empId,
  e.name AS employeeName,
  a.date,
  a.check_in AS checkIn,
  a.check_out AS checkOut,
  a.status,
  a.check_in_photo AS checkInPhoto,
  a.check_out_photo AS checkOutPhoto,
  a.check_in_location AS checkInLocation,
  a.check_out_location AS checkOutLocation,
  a.is_manual_entry AS isManualEntry,
  a.manual_entry_reason AS manualEntryReason,
  a.admin_id AS adminId,
  a.created_at AS createdAt,
  a.updated_at AS updatedAt
`;

async function statusWithLateRule(status, checkIn, checkOut) {
  // 1. If it's a manual entry without times, trust the provided status
  if (!checkIn && !checkOut) {
    return status;
  }

  // 2. IMPORTANT: If there is no Check-Out yet, don't calculate final status.
  // Just return 'Present' while the session is active.
  if (checkIn && !checkOut) {
    return 'Present';
  }

  // 3. Only calculate rules if BOTH checkIn and checkOut are present
  if (checkIn && checkOut) {
    const { getSetting } = require('./settings.service');
    const officeTimings = await getSetting('office_timings').catch(() => null);
    
    const startTimeStr = officeTimings?.open || '09:30';
    const endTimeStr = officeTimings?.close || '18:30';
    const thresholdMins = parseInt(officeTimings?.late_threshold) || 15;
    const minHalfDayHours = parseFloat(officeTimings?.half_day_hours) || 4;
    
    const officeStart = dayjs.tz(`2000-01-01 ${startTimeStr}`);
    const officeEnd = dayjs.tz(`2000-01-01 ${endTimeStr}`);
    const thresholdTime = officeStart.add(thresholdMins, 'minute');
    
    const cin = dayjs.tz(`2000-01-01 ${checkIn}`);
    const cout = dayjs.tz(`2000-01-01 ${checkOut}`);
    
    // Duration Rule
    const durationHours = cout.diff(cin, 'hour', true);
    if (durationHours < minHalfDayHours) {
      return 'HalfDay';
    }

    // Check-In (Late) Rule
    if (cin.isAfter(thresholdTime)) {
      return 'HalfDay';
    } else if (cin.isAfter(officeStart)) {
      return 'Late';
    }

    // Check-Out (Early) Rule
    if (cout.isBefore(officeEnd)) {
      return 'HalfDay';
    }

    return 'Present';
  }

  return status;
}




async function findApprovedLeave(employeeId, date) {
  const rows = await query(
    `SELECT id
     FROM leave_requests
     WHERE employee_id = :employeeId
       AND admin_status = 'Approved'
       AND :date BETWEEN start_date AND end_date
     LIMIT 1`,
    { employeeId, date }
  );
  return rows[0] || null;
}

async function autoCloseIncompleteSessions() {
  const dateStr = today();
  // Convert any 'Present', 'Late', or 'WFH' records from PAST days that are missing a check_out into 'HalfDay'
  await query(
    `UPDATE attendance 
     SET status = 'HalfDay', 
         manual_entry_reason = COALESCE(manual_entry_reason, 'Auto-closed: Missing check-out')
     WHERE date < :today 
       AND check_out IS NULL 
       AND is_manual_entry = FALSE
       AND status IN ('Present', 'Late', 'WFH')`,
    { today: dateStr }
  );
}

async function listAttendance(filters) {
  // Run auto-close before listing to ensure latest data
  await autoCloseIncompleteSessions();

  const params = {};
  const clauses = [];

  if (filters.date) {
    clauses.push('a.date = :date');
    params.date = filters.date;
  }

  if (filters.employeeId) {
    clauses.push('a.employee_id = :employeeId');
    params.employeeId = filters.employeeId;
  }

  if (filters.status) {
    clauses.push('a.status = :status');
    params.status = filters.status;
  }

  if (filters.search) {
    clauses.push('(e.name LIKE :search OR e.emp_id LIKE :search)');
    params.search = `%${filters.search}%`;
  }

  if (filters.excludeStatus) {
    clauses.push('a.status != :excludeStatus');
    params.excludeStatus = filters.excludeStatus;
  }

  const whereClause = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  
  const page = parseInt(filters.page) || 1;
  const limit = filters.isExport === 'true' ? 5000 : (parseInt(filters.limit) || 10);
  const offset = (page - 1) * limit;

  const logs = await query(
    `SELECT ${attendanceSelect}
     FROM attendance a
     JOIN employees e ON e.id = a.employee_id
     ${whereClause}
     ORDER BY a.date DESC, e.name ASC
     LIMIT :limit OFFSET :offset`,
    { ...params, limit, offset }
  );

  const [countResult] = await query(
    `SELECT COUNT(*) as total
     FROM attendance a
     JOIN employees e ON e.id = a.employee_id
     ${whereClause}`,
    params
  );

  // Stats only for a specific date or search filter
  let stats = null;
  if (params.date) {
    const [activeCountRes] = await query(
      `SELECT COUNT(*) as total FROM employees WHERE status = 'Active'`
    );
    const totalActive = Number(activeCountRes.total || 0);

    const statsRows = await query(
      `SELECT status, COUNT(*) AS total
       FROM attendance
       WHERE date = :date
       GROUP BY status`,
      { date: params.date }
    );

    stats = { Present: 0, Absent: 0, Late: 0, WFH: 0, HalfDay: 0, Leave: 0, Holiday: 0 };
    let markedTotal = 0;
    statsRows.forEach((row) => {
      stats[row.status] = Number(row.total);
      if (['Present', 'Late', 'WFH', 'HalfDay', 'Leave', 'Holiday'].includes(row.status)) {
        markedTotal += Number(row.total);
      }
    });

    // Absent is Total Active - (Everyone who has a record that isn't already 'Absent')
    // Wait, if some records are already marked 'Absent' manually, they are in stats['Absent'].
    // So actual Absent = (Total Active - markedTotal)
    stats.Absent = Math.max(0, totalActive - markedTotal);
  }

  return {
    data: logs,
    pagination: {
      total: countResult.total,
      page,
      limit,
      totalPages: Math.ceil(countResult.total / limit)
    },
    stats
  };
}

async function manualEntry(payload, adminId) {
  const finalStatus = payload.status;

  const approvedLeave = await findApprovedLeave(payload.employeeId, payload.date);

  // Removed leave conflict check as per user request to allow overwriting leave with attendance
  /*
  if (approvedLeave && finalStatus !== 'Leave') {
    const error = new Error('Employee ki is date ki Leave already approved hai. Attendance mark nahi ki ja sakti.');
    error.status = 409;
    throw error;
  }
  */

  return transaction(async (connection) => {
    const [existingRows] = await connection.execute(
      `SELECT * FROM attendance WHERE employee_id = :employeeId AND date = :date LIMIT 1`,
      { employeeId: payload.employeeId, date: payload.date }
    );
    const existing = existingRows[0] || null;

    if (existing) {
      await connection.execute(
        `UPDATE attendance
         SET check_in = :checkIn,
             check_out = :checkOut,
             status = :status,
             is_manual_entry = TRUE,
             manual_entry_reason = :reason,
             admin_id = :adminId
         WHERE id = :id`,
        {
          id: existing.id,
          checkIn: payload.checkIn || null,
          checkOut: payload.checkOut || null,
          status: finalStatus,
          reason: payload.manualEntryReason,
          adminId
        }
      );

      const [updatedRows] = await connection.execute(
        `SELECT a.*, e.name as employeeName 
         FROM attendance a 
         JOIN employees e ON e.id = a.employee_id 
         WHERE a.id = :id LIMIT 1`,
        { id: existing.id }
      );

      await writeAudit(connection, {
        module: 'attendance',
        entityId: existing.id,
        action: 'manual_update',
        adminId,
        employeeId: payload.employeeId,
        oldValue: existing,
        newValue: updatedRows[0]
      });

      return updatedRows[0];
    }

    const [result] = await connection.execute(
      `INSERT INTO attendance
       (employee_id, date, check_in, check_out, status, is_manual_entry, manual_entry_reason, admin_id)
       VALUES (:employeeId, :date, :checkIn, :checkOut, :status, TRUE, :reason, :adminId)`,
      {
        employeeId: payload.employeeId,
        date: payload.date,
        checkIn: payload.checkIn || null,
        checkOut: payload.checkOut || null,
        status: finalStatus,
        reason: payload.manualEntryReason,
        adminId
      }
    );

    const [createdRows] = await connection.execute(
      `SELECT a.*, e.name as employeeName, e.manager_id
       FROM attendance a 
       JOIN employees e ON e.id = a.employee_id 
       WHERE a.id = :id LIMIT 1`,
      { id: result.insertId }
    );

    const createdRecord = createdRows[0];

    await writeAudit(connection, {
      module: 'attendance',
      entityId: result.insertId,
      action: 'manual_create',
      adminId,
      employeeId: payload.employeeId,
      oldValue: null,
      newValue: createdRecord
    });

    // Notify employee that admin marked their attendance
    sendNotification('user', payload.employeeId, NotificationTypes.ATTENDANCE_MARKED, 
      `Admin has marked your attendance for ${payload.date} as ${finalStatus}.`,
      { attendanceId: result.insertId, status: finalStatus, date: payload.date }
    );

    return createdRecord;
  });
}

async function manualBulkEntry(payload, adminId) {
  const { employeeIds, date, status, manualEntryReason, checkIn, checkOut } = payload;
  
  return transaction(async (connection) => {
    const finalStatus = status;
    const affectedEmployees = [];

    for (const empId of employeeIds) {
      // Get employee name for audit log
      const [empRows] = await connection.execute(
        `SELECT name, emp_id FROM employees WHERE id = :id`,
        { id: empId }
      );
      if (empRows.length > 0) {
        affectedEmployees.push(`${empRows[0].name} (${empRows[0].emp_id})`);
      }

      const [existingRows] = await connection.execute(
        `SELECT id FROM attendance WHERE employee_id = :empId AND date = :date LIMIT 1`,
        { empId, date }
      );
      const existing = existingRows[0];

      if (existing) {
        await connection.execute(
          `UPDATE attendance
           SET check_in = :checkIn, check_out = :checkOut, status = :status,
               is_manual_entry = TRUE, manual_entry_reason = :reason, admin_id = :adminId
           WHERE id = :id`,
          {
            id: existing.id,
            checkIn: checkIn || null,
            checkOut: checkOut || null,
            status: finalStatus,
            reason: manualEntryReason,
            adminId
          }
        );
      } else {
        await connection.execute(
          `INSERT INTO attendance
           (employee_id, date, check_in, check_out, status, is_manual_entry, manual_entry_reason, admin_id)
           VALUES (:empId, :date, :checkIn, :checkOut, :status, TRUE, :reason, :adminId)`,
          {
            empId,
            date,
            checkIn: checkIn || null,
            checkOut: checkOut || null,
            status: finalStatus,
            reason: manualEntryReason,
            adminId
          }
        );
      }
    }

    // Write a SINGLE audit log for the bulk action
    await writeAudit(connection, {
      module: 'attendance',
      entityId: 0, // 0 indicates a bulk/multi-entity action
      action: 'bulk_manual_entry',
      adminId,
      newValue: {
        count: employeeIds.length,
        employees: affectedEmployees,
        status: finalStatus,
        date,
        reason: manualEntryReason
      }
    });

    return { success: true, count: employeeIds.length };
  });
}

async function updateAttendance(id, payload, adminId) {
  return transaction(async (connection) => {
    const [existingRows] = await connection.execute(
      `SELECT * FROM attendance WHERE id = :id LIMIT 1`,
      { id }
    );
    const existing = existingRows[0];

    if (!existing) {
      const error = new Error('Attendance record not found.');
      error.status = 404;
      throw error;
    }

    const nextStatus = await statusWithLateRule(
      payload.status || existing.status, 
      payload.checkIn || existing.check_in,
      payload.checkOut || existing.check_out
    );

    const approvedLeave = await findApprovedLeave(existing.employee_id, existing.date);

    // Removed leave conflict check as per user request to allow overwriting leave with attendance
    /*
    if (approvedLeave && nextStatus !== 'Leave') {
      const error = new Error('Employee ki is date ki Leave already approved hai. Attendance update nahi ki ja sakti.');
      error.status = 409;
      throw error;
    }
    */

    await connection.execute(
      `UPDATE attendance
       SET check_in = :checkIn,
           check_out = :checkOut,
           status = :status,
           is_manual_entry = TRUE,
           manual_entry_reason = COALESCE(:reason, manual_entry_reason),
           admin_id = :adminId
       WHERE id = :id`,
      {
        id,
        checkIn: payload.checkIn ?? existing.check_in,
        checkOut: payload.checkOut ?? existing.check_out,
        status: nextStatus,
        reason: payload.manualEntryReason || null,
        adminId
      }
    );

    const [updatedRows] = await connection.execute(
      `SELECT a.*, e.name as employeeName 
       FROM attendance a 
       JOIN employees e ON e.id = a.employee_id 
       WHERE a.id = :id LIMIT 1`,
      { id }
    );

    const updatedRecord = updatedRows[0];

    await writeAudit(connection, {
      module: 'attendance',
      entityId: id,
      action: 'patch_update',
      adminId,
      employeeId: existing.employee_id,
      oldValue: existing,
      newValue: updatedRecord
    });

    // Notify employee that admin updated their attendance
    sendNotification('user', existing.employee_id, NotificationTypes.ATTENDANCE_MARKED, 
      `Admin has updated your attendance for ${existing.date} to ${nextStatus}.`,
      { attendanceId: id, status: nextStatus, date: existing.date }
    );

    return updatedRecord;
  });
}

async function trendStats(days = 7) {
  const normalizedDays = Math.min(Math.max(Number(days) || 7, 7), 30);

  return query(
    `SELECT
       date,
       SUM(status IN ('Present', 'WFH')) AS present,
       SUM(status = 'Absent') AS absent,
       SUM(status = 'Late') AS late,
       SUM(status = 'HalfDay') AS halfDay,
       SUM(status = 'Leave') AS leaves
     FROM attendance
     WHERE date >= DATE_SUB(CURDATE(), INTERVAL :days DAY)
     GROUP BY date
     ORDER BY date ASC`,
    { days: normalizedDays - 1 }
  );
}

async function recordCheckIn(employeeId, payload) {
  const date = dayjs().tz().format('YYYY-MM-DD');
  const time = dayjs().tz().format('HH:mm:ss');
  console.log(`[Backend] Recording Check-In: Emp=${employeeId}, Date=${date}, Time=${time}`);
  const finalStatus = await statusWithLateRule('Present', time, null);
  console.log(`[Backend] Calculated Status: ${finalStatus}`);


  // Check if already checked in today (but ignore if it's just a 'Leave' record)
  const existing = await query(
    `SELECT id, status FROM attendance WHERE employee_id = :employeeId AND date = :date LIMIT 1`,
    { employeeId, date }
  );

  if (existing.length > 0 && existing[0].status !== 'Leave') {
    const error = new Error('You have already checked in for today.');
    error.status = 400;
    throw error;
  }

 
  return transaction(async (connection) => {
    console.log(`[Backend] Starting DB Transaction...`);
    if (existing.length > 0 && existing[0].status === 'Leave') {
      // Overwrite existing leave record
      await connection.execute(
        `UPDATE attendance 
         SET check_in = :time, status = :status, check_in_photo = :photo, check_in_location = :location, is_manual_entry = FALSE
         WHERE id = :id`,
        {
          id: existing[0].id,
          time,
          status: finalStatus,
          photo: payload.photo || null,
          location: payload.location || null
        }
      );

      await writeAudit(connection, {
        module: 'attendance',
        entityId: existing[0].id,
        action: 'check_in_overwrite_leave',
        employeeId,
        newValue: { date, time, status: finalStatus, location: payload.location }
      });

      return { id: existing[0].id, date, checkIn: time, status: finalStatus };
    }

    const [result] = await connection.execute(
      `INSERT INTO attendance (employee_id, date, check_in, status, check_in_photo, check_in_location)
       VALUES (:employeeId, :date, :time, :status, :photo, :location)`,
      {
        employeeId,
        date,
        time,
        status: finalStatus,
        photo: payload.photo || null,
        location: payload.location || null
      }
    );
    console.log(`[Backend] Check-In inserted, ID: ${result.insertId}`);

    await writeAudit(connection, {
      module: 'attendance',
      entityId: result.insertId,
      action: 'check_in',
      employeeId,
      newValue: { date, time, status: finalStatus, location: payload.location }
    });

    // Fetch employee and manager info for notification
    const [empInfo] = await connection.execute(
      `SELECT name, manager_id FROM employees WHERE id = :employeeId`,
      { employeeId }
    );
    const empName = empInfo[0]?.name || 'Employee';
    const managerId = empInfo[0]?.manager_id;

    // Notify Admins
    sendNotification('admin', null, NotificationTypes.CHECK_IN, 
      `${empName} has checked in at ${time}.`,
      { employeeId, employeeName: empName, time, status: finalStatus }
    );

    // Notify Manager if exists
    if (managerId) {
      sendNotification('manager', managerId, NotificationTypes.CHECK_IN, 
        `${empName} has checked in at ${time}.`,
        { employeeId, employeeName: empName, time, status: finalStatus }
      );
    }

    return { id: result.insertId, date, checkIn: time, status: finalStatus };
  });
}

async function recordCheckOut(employeeId, payload) {
  const date = dayjs().tz().format('YYYY-MM-DD');
  const time = dayjs().tz().format('HH:mm:ss');
  
  console.log(`Checking out: EmpID=${employeeId}, Date=${date}`);

  // Check if checked in today and not already checked out
  const existing = await query(
    `SELECT id, date, check_in, status FROM attendance WHERE employee_id = :employeeId AND date = :date AND check_out IS NULL LIMIT 1`,
    { employeeId, date }
  );

  console.log('Existing Record Found:', existing);

  if (existing.length === 0) {
    const error = new Error('You have not checked in for today or have already checked out.');
    error.status = 400;
    throw error;
  }

  // Recalculate status based on checkout time
  const finalStatus = await statusWithLateRule(existing[0].status, existing[0].check_in, time);

  return transaction(async (connection) => {
    // Update record
    console.log(`Updating Record ID=${existing[0].id} with photo=${payload.photo}, status=${finalStatus}`);
    await connection.execute(
      `UPDATE attendance 
       SET check_out = :time, check_out_photo = :photo, check_out_location = :location, status = :status
       WHERE id = :id`,
      {
        id: existing[0].id,
        time,
        status: finalStatus,
        photo: payload.photo || null,
        location: payload.location || null
      }
    );

    await writeAudit(connection, {
      module: 'attendance',
      entityId: existing[0].id,
      action: 'check_out',
      employeeId,
      oldValue: existing[0],
      newValue: { checkOut: time, status: finalStatus, location: payload.location }
    });

    // Fetch employee and manager info for notification
    const [empInfo] = await connection.execute(
      `SELECT name, manager_id FROM employees WHERE id = :employeeId`,
      { employeeId }
    );
    const empName = empInfo[0]?.name || 'Employee';
    const managerId = empInfo[0]?.manager_id;

    // Notify Admins
    sendNotification('admin', null, NotificationTypes.CHECK_OUT, 
      `${empName} has checked out at ${time}.`,
      { employeeId, employeeName: empName, time, status: finalStatus }
    );

    // Notify Manager if exists
    if (managerId) {
      sendNotification('manager', managerId, NotificationTypes.CHECK_OUT, 
        `${empName} has checked out at ${time}.`,
        { employeeId, employeeName: empName, time, status: finalStatus }
      );
    }

    return { id: existing[0].id, date, checkOut: time, status: finalStatus };
  });
}

async function syncAttendanceStatuses(startDate, endDate) {
  // 1. Get all records in range that are NOT manual entries (since manual entries are trusted)
  const records = await query(
    `SELECT id, check_in, check_out, status, date 
     FROM attendance 
     WHERE date BETWEEN :startDate AND :endDate 
     AND is_manual_entry = FALSE`,
    { startDate, endDate }
  );

  for (const record of records) {
    const newStatus = await statusWithLateRule(record.status, record.check_in, record.check_out);
    if (newStatus !== record.status) {
      await query(
        `UPDATE attendance SET status = :status WHERE id = :id`,
        { status: newStatus, id: record.id }
      );
    }
  }
}

module.exports = {
  listAttendance,
  manualEntry,
  manualBulkEntry,
  trendStats,
  updateAttendance,
  recordCheckIn,
  recordCheckOut,
  autoCloseIncompleteSessions,
  syncAttendanceStatuses
};
