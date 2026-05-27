const dayjs = require('dayjs');
const utc = require('dayjs/plugin/utc');
const timezone = require('dayjs/plugin/timezone');
const isBetween = require('dayjs/plugin/isBetween');
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(isBetween);
dayjs.tz.setDefault('Asia/Kolkata');

const { query, transaction } = require('../config/db');
const { env } = require('../config/env');
const { writeAudit } = require('./audit.service');
const { today } = require('../utils/dates');
const { sendNotification, NotificationTypes } = require('./notification.service');
const { emitRefresh } = require('./socket.service');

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

/**
 * Core Logic: Calculates status based on strict office rules
 */
async function statusWithLateRule(status, checkIn, checkOut) {
  if (!checkIn && !checkOut) return status;

  const { getSetting } = require('./settings.service');
  const officeTimings = await getSetting('office_timings').catch(() => null);

  const startTimeStr = officeTimings?.open || '09:00';
  const endTimeStr = officeTimings?.close || '18:00';
  const thresholdMins = parseInt(officeTimings?.late_threshold) || 15;
  const minHalfDayHours = parseFloat(officeTimings?.half_day_hours) || 4;

  const todayDate = dayjs().format('YYYY-MM-DD');
  const officeStart = dayjs.tz(`${todayDate} ${startTimeStr}`);
  const officeEnd = dayjs.tz(`${todayDate} ${endTimeStr}`);
  const thresholdTime = officeStart.add(thresholdMins, 'minute');

  const cin = dayjs.tz(`${todayDate} ${checkIn}`);

  // If only check-in exists
  if (checkIn && !checkOut) {
    if (cin.isAfter(thresholdTime)) return 'Late';
    return 'Present';
  }

  // If both exist
  if (checkIn && checkOut) {
    const cout = dayjs.tz(`${todayDate} ${checkOut}`);
    const durationHours = cout.diff(cin, 'hour', true);

    // 1. Duration Rule (Half Day)
    if (durationHours < minHalfDayHours) return 'HalfDay';

    // 2. Late Rule
    if (cin.isAfter(thresholdTime)) return 'Late';

    return 'Present';
  }

  return status;
}

async function getOfficeConfig() {
  const { getSetting } = require('./settings.service');
  const config = await getSetting('office_timings').catch(() => null);
  return {
    open: config?.open || '09:00',
    close: config?.close || '18:00',
    threshold: parseInt(config?.late_threshold) || 15,
    halfDay: parseFloat(config?.half_day_hours) || 4,
    workingDays: config?.workingDays || ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
  };
}

async function recordCheckIn(employeeId, payload) {
  const config = await getOfficeConfig();
  const now = dayjs().tz();
  const date = now.format('YYYY-MM-DD');
  const time = now.format('HH:mm:ss');
  const currentDay = now.format('ddd'); // Mon, Tue...

  // 1. Check if today is a working day
  if (!config.workingDays.includes(currentDay)) {
    const error = new Error(`Today is an official holiday (${currentDay}). Attendance not required.`);
    error.status = 403;
    throw error;
  }

  // 2. Strict Time Window Check
  const officeStart = dayjs.tz(`${date} ${config.open}`);
  const officeEnd = dayjs.tz(`${date} ${config.close}`);

  if (now.isBefore(officeStart)) {
    const error = new Error(`Office is not open yet. Please check in after ${config.open}.`);
    error.status = 403;
    throw error;
  }

  if (now.isAfter(officeEnd)) {
    const error = new Error(`Office is closed. Shift ended at ${config.close}.`);
    error.status = 403;
    throw error;
  }

  // Calculate Initial Status
  const finalStatus = await statusWithLateRule('Present', time, null);

  // Check if already checked in
  const existing = await query(
    `SELECT id, status FROM attendance WHERE employee_id = :employeeId AND date = :date LIMIT 1`,
    { employeeId, date }
  );

  if (existing.length > 0) {
    if (existing[0].status === 'Leave' || existing[0].status === 'Holiday') {
      const error = new Error(`Today is marked as ${existing[0].status}. You cannot mark attendance.`);
      error.status = 403;
      throw error;
    }

    if (existing[0].check_in) {
      const error = new Error('You have already checked in for today.');
      error.status = 400;
      throw error;
    }
  }

  return transaction(async (connection) => {
    if (existing.length > 0) {
      await connection.execute(
        `UPDATE attendance 
         SET check_in = :time, status = :status, check_in_photo = :photo, check_in_location = :location, is_manual_entry = FALSE
         WHERE id = :id`,
        { id: existing[0].id, time, status: finalStatus, photo: payload.photo || null, location: payload.location || null }
      );
      return { id: existing[0].id, date, checkIn: time, status: finalStatus };
    }

    const [result] = await connection.execute(
      `INSERT INTO attendance (employee_id, date, check_in, status, check_in_photo, check_in_location)
       VALUES (:employeeId, :date, :time, :status, :photo, :location)`,
      { employeeId, date, time, status: finalStatus, photo: payload.photo || null, location: payload.location || null }
    );

    await writeAudit(connection, {
      module: 'attendance',
      entityId: result.insertId,
      action: 'check_in',
      employeeId,
      newValue: { date, time, status: finalStatus }
    });

    emitRefresh(employeeId);
    emitRefresh('admin_room');

    return { id: result.insertId, date, checkIn: time, status: finalStatus };
  });
}

async function recordCheckOut(employeeId, payload) {
  const config = await getOfficeConfig();
  const now = dayjs().tz();
  const date = now.format('YYYY-MM-DD');
  const time = now.format('HH:mm:ss');

  const existing = await query(
    `SELECT id, date, check_in, status FROM attendance WHERE employee_id = :employeeId AND date = :date AND check_out IS NULL LIMIT 1`,
    { employeeId, date }
  );

  if (existing.length === 0) {
    const error = new Error('No active check-in session found for today.');
    error.status = 400;
    throw error;
  }

  const finalStatus = await statusWithLateRule(existing[0].status, existing[0].check_in, time);

  return transaction(async (connection) => {
    await connection.execute(
      `UPDATE attendance 
       SET check_out = :time, check_out_photo = :photo, check_out_location = :location, status = :status
       WHERE id = :id`,
      { id: existing[0].id, time, status: finalStatus, photo: payload.photo || null, location: payload.location || null }
    );

    await writeAudit(connection, {
      module: 'attendance',
      entityId: existing[0].id,
      action: 'check_out',
      employeeId,
      newValue: { checkOut: time, status: finalStatus }
    });

    emitRefresh(employeeId);
    emitRefresh('admin_room');

    return { id: existing[0].id, date, checkOut: time, status: finalStatus };
  });
}

async function findApprovedLeave(employeeId, date) {
  const rows = await query(
    `SELECT id FROM leave_requests WHERE employee_id = :employeeId AND admin_status = 'Approved' AND :date BETWEEN start_date AND end_date LIMIT 1`,
    { employeeId, date }
  );
  return rows[0] || null;
}

async function autoCloseIncompleteSessions() {
  const dateStr = today();
  await query(
    `UPDATE attendance 
     SET status = 'HalfDay', manual_entry_reason = COALESCE(manual_entry_reason, 'Auto-closed: Missing check-out')
     WHERE date < :today AND check_out IS NULL AND is_manual_entry = FALSE AND status IN ('Present', 'Late', 'WFH')`,
    { today: dateStr }
  );
}

async function listAttendance(filters) {
  const params = {};
  const clauses = [];

  if (filters.date) { clauses.push('a.date = :date'); params.date = filters.date; }
  if (filters.employeeId) { clauses.push('a.employee_id = :employeeId'); params.employeeId = filters.employeeId; }
  if (filters.managerId) { clauses.push('(e.manager_id = :managerId OR e.id = :managerId)'); params.managerId = filters.managerId; }
  if (filters.status) { clauses.push('a.status = :status'); params.status = filters.status; }
  if (filters.search) { clauses.push('(e.name LIKE :search OR e.emp_id LIKE :search)'); params.search = `%${filters.search}%`; }

  const whereClause = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const page = parseInt(filters.page) || 1;
  const limit = parseInt(filters.limit) || 10;
  const offset = (page - 1) * limit;

  const logs = await query(
    `SELECT ${attendanceSelect} FROM attendance a JOIN employees e ON e.id = a.employee_id ${whereClause} ORDER BY a.date DESC LIMIT :limit OFFSET :offset`,
    { ...params, limit, offset }
  );

  const [countResult] = await query(`SELECT COUNT(*) as total FROM attendance a JOIN employees e ON e.id = a.employee_id ${whereClause}`, params);

  // Get status breakdown for the same filters
  const statsRows = await query(
    `SELECT a.status, COUNT(*) as count 
     FROM attendance a 
     JOIN employees e ON e.id = a.employee_id 
     ${whereClause} 
     GROUP BY a.status`,
    params
  );

  const stats = {
    Present: 0,
    Absent: 0,
    Late: 0,
    WFH: 0,
    HalfDay: 0,
    Leave: 0,
    UnapprovedLeave: 0
  };

  statsRows.forEach(row => {
    if (stats.hasOwnProperty(row.status)) {
      stats[row.status] = row.count;
    }
  });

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
  const { employeeId, date, checkIn, checkOut, status, manualEntryReason } = payload;

  // Admin entry: We don't block for Leave/Holiday here as Admin has authority to override
  const existing = await query(
    `SELECT id FROM attendance WHERE employee_id = :employeeId AND date = :date LIMIT 1`,
    { employeeId, date }
  );

  return transaction(async (connection) => {
    let recordId;
    if (existing.length > 0) {
      recordId = existing[0].id;
      await connection.execute(
        `UPDATE attendance 
         SET check_in = :checkIn, check_out = :checkOut, status = :status, 
             is_manual_entry = TRUE, manual_entry_reason = :manualEntryReason, admin_id = :adminId
         WHERE id = :id`,
        { id: recordId, checkIn, checkOut, status, manualEntryReason, adminId }
      );
    } else {
      const [result] = await connection.execute(
        `INSERT INTO attendance (employee_id, date, check_in, check_out, status, is_manual_entry, manual_entry_reason, admin_id)
         VALUES (:employeeId, :date, :checkIn, :checkOut, :status, TRUE, :manualEntryReason, :adminId)`,
        { employeeId, date, checkIn, checkOut, status, manualEntryReason, adminId }
      );
      recordId = result.insertId;
    }

    await writeAudit(connection, {
      module: 'attendance',
      entityId: recordId,
      action: existing.length > 0 ? 'manual_update' : 'manual_entry',
      employeeId,
      newValue: { date, checkIn, checkOut, status, manualEntryReason, adminId }
    });

    emitRefresh(employeeId);
    emitRefresh('admin_room');

    return { id: recordId, employeeId, date, status };
  });
}

async function manualBulkEntry(payload, adminId) {
  const { employeeIds, date, status, manualEntryReason } = payload;
  const results = [];

  for (const employeeId of employeeIds) {
    const res = await manualEntry({
      employeeId,
      date,
      status,
      manualEntryReason,
      checkIn: status === 'Present' || status === 'Late' ? '09:00:00' : null,
      checkOut: status === 'Present' || status === 'Late' ? '18:00:00' : null
    }, adminId);
    results.push(res);
  }

  return results;
}

async function updateAttendance(id, payload, adminId) {
  const existing = await query(`SELECT * FROM attendance WHERE id = :id`, { id });
  if (existing.length === 0) {
    const error = new Error('Attendance record not found.');
    error.status = 404;
    throw error;
  }

  const updates = {
    checkIn: payload.checkIn ?? existing[0].check_in,
    checkOut: payload.checkOut ?? existing[0].check_out,
    status: payload.status ?? existing[0].status,
    manualEntryReason: payload.manualEntryReason || existing[0].manual_entry_reason,
    adminId
  };

  return transaction(async (connection) => {
    await connection.execute(
      `UPDATE attendance 
       SET check_in = :checkIn, check_out = :checkOut, status = :status, 
           is_manual_entry = TRUE, manual_entry_reason = :manualEntryReason, admin_id = :adminId
       WHERE id = :id`,
      { id, ...updates }
    );

    await writeAudit(connection, {
      module: 'attendance',
      entityId: id,
      action: 'admin_edit',
      employeeId: existing[0].employee_id,
      newValue: updates
    });

    emitRefresh(existing[0].employee_id);
    emitRefresh('admin_room');

    return { id, ...updates };
  });
}

async function trendStats(days = 7) {
  const stats = await query(
    `SELECT date, 
            COUNT(CASE WHEN status IN ('Present', 'Late', 'WFH', 'HalfDay') THEN 1 END) as present,
            COUNT(CASE WHEN status = 'Absent' THEN 1 END) as absent
     FROM attendance
     WHERE date >= DATE_SUB(CURDATE(), INTERVAL :days DAY)
     GROUP BY date
     ORDER BY date ASC`,
    { days }
  );
  return stats;
}

module.exports = {
  listAttendance,
  recordCheckIn,
  recordCheckOut,
  autoCloseIncompleteSessions,
  statusWithLateRule,
  manualEntry,
  manualBulkEntry,
  updateAttendance,
  trendStats
};
