const { query, transaction } = require('../config/db');
const { datesBetween, inclusiveDayCount } = require('../utils/dates');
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

  const [empRows] = await query(
    `SELECT manager_id FROM employees WHERE id = :employeeId`,
    { employeeId: payload.employeeId }
  );
  const managerId = empRows[0]?.manager_id;
  const managerStatus = managerId ? (payload.managerStatus || 'Pending') : 'Approved';

  return transaction(async (connection) => {
    const [result] = await connection.execute(
      `INSERT INTO leave_requests
       (employee_id, type, start_date, end_date, total_days, reason, manager_status, admin_status)
       VALUES (:employeeId, :type, :startDate, :endDate, :totalDays, :reason, :managerStatus, 'Pending')`,
      {
        employeeId: payload.employeeId,
        type: payload.type,
        startDate: payload.startDate,
        endDate: payload.endDate,
        totalDays,
        reason: payload.reason,
        managerStatus
      }
    );

    const [rows] = await connection.execute(
      `SELECT ${leaveSelect}
       FROM leave_requests lr
       JOIN employees e ON e.id = lr.employee_id
       WHERE lr.id = :id
       LIMIT 1`,
      { id: result.insertId }
    );

    await writeAudit(connection, {
      module: 'leave',
      entityId: result.insertId,
      action: 'apply_leave',
      employeeId: payload.employeeId,
      newValue: rows[0]
    });

    const leaveRequest = rows[0];

    // Notify Manager
    if (managerId) {
      sendNotification('manager', managerId, NotificationTypes.LEAVE_APPLIED, 
        `${leaveRequest.employeeName} has applied for ${leaveRequest.type} leave from ${leaveRequest.startDate} to ${leaveRequest.endDate}.`,
        { leaveId: result.insertId, employeeId: payload.employeeId, employeeName: leaveRequest.employeeName }
      );
    }

    // Notify Admins
    sendNotification('admin', null, NotificationTypes.LEAVE_APPLIED, 
      `${leaveRequest.employeeName} has applied for leave.`,
      { leaveId: result.insertId, employeeId: payload.employeeId, employeeName: leaveRequest.employeeName }
    );

    return leaveRequest;
  });
}

async function updateStatus(id, payload, reviewerId, reviewerRole) {
  const isManager = reviewerRole === 'Manager';
  const statusValue = isManager ? payload.managerStatus : payload.adminStatus;

  if (statusValue === 'Rejected' && !payload.rejectionReason && !payload.reason) {
    const error = new Error('rejectionReason is mandatory when rejecting a leave request.');
    error.status = 400;
    throw error;
  }

  return transaction(async (connection) => {
    const [rows] = await connection.execute(
      `SELECT * FROM leave_requests WHERE id = :id LIMIT 1`,
      { id }
    );
    const leave = rows[0];

    if (!leave) {
      const error = new Error('Leave request not found.');
      error.status = 404;
      throw error;
    }

    const updateFields = [];
    const updateParams = {
      id,
      statusValue,
      note: payload.note || payload.rejectionReason || payload.reason || null
    };

    if (isManager) {
      updateFields.push('manager_status = :statusValue');
      updateFields.push('manager_note = :note');

      // If manager rejects, admin status becomes "Not Forwarded"
      if (statusValue === 'Rejected') {
        updateFields.push('admin_status = "Not Forwarded"');
      }
    } else {
      updateFields.push('admin_status = :statusValue');
      updateFields.push('admin_note = :note');
      updateFields.push('reviewed_by_admin_id = :reviewerId');
      updateParams.reviewerId = reviewerId;
    }

    await connection.execute(
      `UPDATE leave_requests SET ${updateFields.join(', ')} WHERE id = :id`,
      updateParams
    );

    // Create attendance records only when FULLY approved (Manager + Admin)
    if (statusValue === 'Approved') {
      // Fetch latest state to check both statuses
      const [fullLeaveRows] = await connection.execute(
        `SELECT lr.*, e.manager_id 
         FROM leave_requests lr
         JOIN employees e ON e.id = lr.employee_id
         WHERE lr.id = :id
         LIMIT 1`,
        { id }
      );
      const fullLeave = fullLeaveRows[0];

      const needsManagerApproval = fullLeave.manager_id !== null;
      const isManagerApproved = fullLeave.manager_status === 'Approved';
      const isAdminApproved = fullLeave.admin_status === 'Approved';

      const shouldMarkAttendance = isAdminApproved && (!needsManagerApproval || isManagerApproved);

      if (shouldMarkAttendance) {
        const dayjs = require('dayjs');
        const dates = datesBetween(
          dayjs(fullLeave.start_date).format('YYYY-MM-DD'),
          dayjs(fullLeave.end_date).format('YYYY-MM-DD')
        );
        for (const date of dates) {
          await connection.execute(
            `INSERT INTO attendance
             (employee_id, date, status, is_manual_entry, manual_entry_reason, admin_id)
             VALUES (:employeeId, :date, 'Leave', TRUE, :reason, :reviewerId)
             ON DUPLICATE KEY UPDATE
               check_in = NULL,
               check_out = NULL,
               status = 'Leave',
               is_manual_entry = TRUE,
               manual_entry_reason = VALUES(manual_entry_reason),
               admin_id = VALUES(admin_id)`,
            {
              employeeId: fullLeave.employee_id,
              date,
              reason: `Approved leave request #${id}`,
              reviewerId: !isManager ? reviewerId : fullLeave.reviewed_by_admin_id
            }
          );
        }
      }
    }

    // Cleanup attendance records if REJECTED
    if (statusValue === 'Rejected') {
      const [leaveRows] = await connection.execute(
        `SELECT start_date, end_date, employee_id FROM leave_requests WHERE id = :id`,
        { id }
      );
      const leaveData = leaveRows[0];
      if (leaveData) {
        await connection.execute(
          `DELETE FROM attendance 
           WHERE employee_id = :employeeId 
             AND status = 'Leave'
             AND date BETWEEN :start AND :end`,
          {
            employeeId: leaveData.employee_id,
            start: leaveData.start_date,
            end: leaveData.end_date
          }
        );
      }
    }

    const [updatedRows] = await connection.execute(
      `SELECT ${leaveSelect}
       FROM leave_requests lr
       JOIN employees e ON e.id = lr.employee_id
       WHERE lr.id = :id
       LIMIT 1`,
      { id }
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

    const updatedLeave = updatedRows[0];
    const statusType = statusValue === 'Approved' ? NotificationTypes.LEAVE_APPROVED : NotificationTypes.LEAVE_REJECTED;
    const reviewerName = isManager ? 'Manager' : 'Admin';

    // Notify Employee
    sendNotification('user', updatedLeave.employeeId, statusType, 
      `Your leave request for ${updatedLeave.startDate} has been ${statusValue.toLowerCase()} by ${reviewerName}.`,
      { leaveId: id, status: statusValue, reviewedBy: reviewerName }
    );

    // If Manager updates, notify Admin
    if (isManager) {
      sendNotification('admin', null, statusType, 
        `Manager has ${statusValue.toLowerCase()} leave request for ${updatedLeave.employeeName}.`,
        { leaveId: id, status: statusValue, employeeId: updatedLeave.employeeId }
      );
    }

    // If Admin updates, notify Manager (if exists)
    if (!isManager && updatedLeave.managerId) {
      sendNotification('manager', updatedLeave.managerId, statusType, 
        `Admin has ${statusValue.toLowerCase()} leave request for ${updatedLeave.employeeName}.`,
        { leaveId: id, status: statusValue, employeeId: updatedLeave.employeeId }
      );
    }

    return updatedLeave;
  });
}

async function monthlySummary(filters) {
  const year = filters.year || new Date().getFullYear();
  const month = filters.month || new Date().getMonth() + 1;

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
     GROUP BY e.id, e.emp_id, e.name
     ORDER BY e.name ASC`,
    { year, month }
  );
}

module.exports = {
  createLeave,
  listLeaves,
  monthlySummary,
  updateStatus
};
