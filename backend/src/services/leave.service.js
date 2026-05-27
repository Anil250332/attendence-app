const { query, transaction } = require('../config/db');
const { datesBetween, workingDatesBetween, inclusiveDayCount } = require('../utils/dates');
const { writeAudit } = require('./audit.service');
const { sendNotification, NotificationTypes } = require('./notification.service');

const leaveSelect = `
  lr.id,
  lr.employee_id AS employeeId,
  e.emp_id AS empId,
  e.name AS employeeName,
  e.role AS employeeRole,
  e.manager_id AS managerId,
  lr.type,
  lr.start_date AS startDate,
  lr.end_date AS endDate,
  lr.total_days AS totalDays,
  lr.reason,
  lr.manager_status AS managerStatus,
  lr.admin_status AS adminStatus,
  lr.rejection_reason AS rejectionReason,
  lr.manager_note AS managerNote,
  lr.admin_note AS adminNote,
  lr.reviewed_by_admin_id AS reviewedByAdminId,
  lr.created_at AS createdAt,
  lr.updated_at AS updatedAt
`;

async function listLeaves(filters) {
  const params = {};
  const clauses = [];

  if (filters.adminStatus) {
    clauses.push('lr.admin_status = :adminStatus');
    params.adminStatus = filters.adminStatus;
  }

  if (filters.managerStatus) {
    clauses.push('lr.manager_status = :managerStatus');
    params.managerStatus = filters.managerStatus;
  }

  if (filters.type) {
    clauses.push('lr.type = :type');
    params.type = filters.type;
  }

  if (filters.employeeId) {
    clauses.push('lr.employee_id = :employeeId');
    params.employeeId = filters.employeeId;
  }

  if (filters.managerId) {
    clauses.push('e.manager_id = :managerId');
    params.managerId = filters.managerId;
  }

  if (filters.search) {
    clauses.push('(e.name LIKE :search OR e.emp_id LIKE :search)');
    params.search = `%${filters.search}%`;
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';

  const page = parseInt(filters.page) || 1;
  const limit = parseInt(filters.limit) || 10;
  const offset = (page - 1) * limit;

  const logs = await query(
    `SELECT ${leaveSelect}
     FROM leave_requests lr
     JOIN employees e ON e.id = lr.employee_id
     ${where}
     ORDER BY lr.created_at DESC
     LIMIT :limit OFFSET :offset`,
    { ...params, limit, offset }
  );

  const [countResult] = await query(
    `SELECT COUNT(*) as total
     FROM leave_requests lr
     JOIN employees e ON e.id = lr.employee_id
     ${where}`,
    params
  );

  return {
    data: logs,
    pagination: {
      total: countResult.total,
      page,
      limit,
      totalPages: Math.ceil(countResult.total / limit)
    }
  };
}

async function createLeave(payload) {
  const dayjs = require('dayjs');
  const start = dayjs(payload.startDate).startOf('day');
  const today = dayjs().startOf('day');
  const minAllowed = today.add(2, 'day');

  if (start.isBefore(minAllowed)) {
    const error = new Error('Leave apply karne ke liye kam se kam 2 din pehle apply karna hoga.');
    error.status = 400;
    throw error;
  }

  const totalDays = inclusiveDayCount(payload.startDate, payload.endDate);

  const empRows = await query(
    `SELECT manager_id FROM employees WHERE id = :employeeId`,
    { employeeId: payload.employeeId }
  );
  const managerId = empRows[0]?.manager_id;
  const managerStatus = managerId ? (payload.managerStatus || 'Pending') : 'Approved';

  const leaveRequest = await transaction(async (connection) => {
    const [result] = await connection.execute(
      `INSERT INTO leave_requests
       (employee_id, type, start_date, end_date, total_days, reason, manager_status, admin_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending')`,
      [
        payload.employeeId,
        payload.type,
        payload.startDate,
        payload.endDate,
        totalDays,
        payload.reason,
        managerStatus
      ]
    );

    const [rows] = await connection.execute(
      `SELECT ${leaveSelect}
       FROM leave_requests lr
       JOIN employees e ON e.id = lr.employee_id
       WHERE lr.id = ?
       LIMIT 1`,
      [result.insertId]
    );

    await writeAudit(connection, {
      module: 'leave',
      entityId: result.insertId,
      action: 'apply_leave',
      employeeId: payload.employeeId,
      newValue: rows[0]
    });

    return { ...rows[0], _insertId: result.insertId };
  });

  // Send notifications AFTER transaction commits successfully
  console.log(`[Leave Service] Leave created for ${leaveRequest.employeeName}. Manager ID: ${managerId}`);

  if (managerId) {
    console.log(`[Leave Service] Sending notification to Manager ID: ${managerId}`);
    await sendNotification('manager', managerId, NotificationTypes.LEAVE_APPLIED, 
      `${leaveRequest.employeeName} has applied for ${leaveRequest.type} leave from ${leaveRequest.startDate} to ${leaveRequest.endDate}.`,
      { leaveId: leaveRequest._insertId, employeeId: payload.employeeId, employeeName: leaveRequest.employeeName }
    );
  }

  console.log(`[Leave Service] Sending notification to Admins`);
  await sendNotification('admin', null, NotificationTypes.LEAVE_APPLIED, 
    `${leaveRequest.employeeName} has applied for leave.`,
    { leaveId: leaveRequest._insertId, employeeId: payload.employeeId, employeeName: leaveRequest.employeeName }
  );

  return leaveRequest;
}

async function updateStatus(id, payload, reviewerId, reviewerRole, isEmployee = false) {
  const isManager = reviewerRole?.toLowerCase() === 'manager';
  const statusValue = isManager ? (payload.managerStatus || payload.adminStatus) : payload.adminStatus;

  if (statusValue === 'Rejected' && !payload.rejectionReason && !payload.reason) {
    const error = new Error('rejectionReason is mandatory when rejecting a leave request.');
    error.status = 400;
    throw error;
  }

  const { updatedLeave, oldStatus } = await transaction(async (connection) => {
    const [rows] = await connection.execute(
      `SELECT lr.*, e.manager_id 
       FROM leave_requests lr
       JOIN employees e ON e.id = lr.employee_id
       WHERE lr.id = ? 
       LIMIT 1`,
      [id]
    );
    const leave = rows[0];

    if (!leave) {
      const error = new Error('Leave request not found.');
      error.status = 404;
      throw error;
    }

    if (isManager && leave.manager_id !== reviewerId) {
      const error = new Error('Access denied. You can only review leaves for your own subordinates.');
      error.status = 403;
      throw error;
    }

    const updateFields = [];
    const updateParams = [];
    
    // Ensure statusValue is not undefined
    const finalStatus = (statusValue || payload.adminStatus || payload.managerStatus || null);
    const note = (payload.note || payload.rejectionReason || payload.reason || null);

    if (isManager) {
      updateFields.push('manager_status = ?');
      updateFields.push('manager_note = ?');
      updateParams.push(finalStatus, note);

      if (finalStatus === 'Rejected') {
        updateFields.push('admin_status = "Not Forwarded"');
      }
    } else {
      updateFields.push('admin_status = ?');
      updateFields.push('admin_note = ?');
      updateFields.push('reviewed_by_admin_id = ?');
      updateParams.push(finalStatus, note, (reviewerId || null));
    }

    updateParams.push(id);
    await connection.execute(
      `UPDATE leave_requests SET ${updateFields.join(', ')} WHERE id = ?`,
      updateParams
    );

    // Create attendance records only when FULLY approved (Manager + Admin)
    if (statusValue === 'Approved') {
      const [fullLeaveRows] = await connection.execute(
        `SELECT lr.*, e.manager_id 
         FROM leave_requests lr
         JOIN employees e ON e.id = lr.employee_id
         WHERE lr.id = ?
         LIMIT 1`,
        [id]
      );
      const fullLeave = fullLeaveRows[0];

      const needsManagerApproval = fullLeave.manager_id !== null;
      const isManagerApproved = fullLeave.manager_status === 'Approved';
      const isAdminApproved = fullLeave.admin_status === 'Approved';

      const shouldMarkAttendance = isAdminApproved && (!needsManagerApproval || isManagerApproved);

      if (shouldMarkAttendance) {
        const dayjs = require('dayjs');
        const dates = workingDatesBetween(
          dayjs(fullLeave.start_date).format('YYYY-MM-DD'),
          dayjs(fullLeave.end_date).format('YYYY-MM-DD')
        );
        
        const attReviewerId = (!isManager ? reviewerId : fullLeave.reviewed_by_admin_id) || null;
        const attReason = `Approved leave request #${id}`;

        for (const date of dates) {
          await connection.execute(
            `INSERT INTO attendance
             (employee_id, date, status, is_manual_entry, manual_entry_reason, admin_id)
             VALUES (?, ?, 'Leave', TRUE, ?, ?)
             ON DUPLICATE KEY UPDATE
               check_in = NULL,
               check_out = NULL,
               status = 'Leave',
               is_manual_entry = TRUE,
               manual_entry_reason = ?,
               admin_id = ?`,
            [fullLeave.employee_id, date, attReason, attReviewerId, attReason, attReviewerId]
          );
        }
      }
    }

    // Cleanup attendance records if REJECTED
    if (statusValue === 'Rejected') {
      const [leaveRows] = await connection.execute(
        `SELECT start_date, end_date, employee_id FROM leave_requests WHERE id = ?`,
        [id]
      );
      const leaveData = leaveRows[0];
      if (leaveData) {
        await connection.execute(
          `DELETE FROM attendance 
           WHERE employee_id = ? 
             AND status = 'Leave'
             AND date BETWEEN ? AND ?`,
          [leaveData.employee_id, leaveData.start_date, leaveData.end_date]
        );
      }
    }

    const [updatedRows] = await connection.execute(
      `SELECT ${leaveSelect}
       FROM leave_requests lr
       JOIN employees e ON e.id = lr.employee_id
       WHERE lr.id = ?
       LIMIT 1`,
      [id]
    );

    await writeAudit(connection, {
      module: 'leave',
      entityId: id,
      action: isManager ? 'manager_approval' : 'admin_approval',
      adminId: !isManager ? reviewerId : null,
      employeeId: isManager ? reviewerId : null,
      oldValue: leave,
      newValue: updatedRows[0]
    });

    return {
      updatedLeave: updatedRows[0],
      oldStatus: isManager ? leave.manager_status : leave.admin_status
    };
  });

  // Send notifications AFTER transaction commits successfully
  if (oldStatus !== statusValue) {
    let statusType = NotificationTypes.LEAVE_APPROVED;
    if (statusValue === 'Rejected') statusType = NotificationTypes.LEAVE_REJECTED;
    if (statusValue === 'Pending') statusType = NotificationTypes.LEAVE_APPLIED;

    const reviewerName = isManager ? 'Manager' : 'Admin';

    // 1. Notify Employee
    await sendNotification('user', updatedLeave.employeeId, statusType, 
      `Your leave request for ${updatedLeave.startDate} has been ${statusValue.toLowerCase()} by ${reviewerName}.`,
      { leaveId: id, status: statusValue, reviewedBy: reviewerName }
    );

    // 2. If Manager updates, notify Admin
    if (isManager) {
      await sendNotification('admin', null, statusType, 
        `Manager has ${statusValue.toLowerCase()} leave request for ${updatedLeave.employeeName}.`,
        { leaveId: id, status: statusValue, employeeId: updatedLeave.employeeId }
      );
    }

    // 3. If Admin updates, notify Manager
    if (!isManager && updatedLeave.managerId && updatedLeave.managerId !== reviewerId) {
      await sendNotification('manager', updatedLeave.managerId, statusType, 
        `Admin has ${statusValue.toLowerCase()} leave request for ${updatedLeave.employeeName}.`,
        { leaveId: id, status: statusValue, employeeId: updatedLeave.employeeId }
      );
    }
  }

  return updatedLeave;
}

async function monthlySummary(filters) {
  const year = filters.year || new Date().getFullYear();
  const month = filters.month || new Date().getMonth() + 1;
  const params = { year, month };
  const clauses = [];

  if (filters.managerId) {
    clauses.push('e.manager_id = :managerId');
    params.managerId = filters.managerId;
  }
  if (filters.employeeId) {
    clauses.push('e.id = :employeeId');
    params.employeeId = filters.employeeId;
  }

  const whereClause = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';

  return query(
    `SELECT
       e.id AS employeeId,
       e.emp_id AS empId,
       e.name AS employeeName,
       COALESCE(SUM(lr.total_days), 0) AS totalLeaves
     FROM employees e
     LEFT JOIN leave_requests lr
       ON lr.employee_id = e.id
      AND lr.admin_status = 'Approved'
      AND YEAR(lr.start_date) = :year
      AND MONTH(lr.start_date) = :month
     ${whereClause}
     GROUP BY e.id, e.emp_id, e.name
     ORDER BY e.name ASC`,
    params
  );
}

module.exports = {
  createLeave,
  listLeaves,
  monthlySummary,
  updateStatus
};
