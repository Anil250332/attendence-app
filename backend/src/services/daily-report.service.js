const dayjs = require('dayjs');
const utc = require('dayjs/plugin/utc');
const timezone = require('dayjs/plugin/timezone');

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.tz.setDefault('Asia/Kolkata');

const { transaction, query } = require('../config/db');
const { writeAudit } = require('./audit.service');
const dailyReportRepository = require('../repositories/daily-report.repository');
const { sendNotification, NotificationTypes } = require('./notification.service');

const TIMEZONE = 'Asia/Kolkata';
const DEFAULT_CUTOFF = '20:00';
const DEFAULT_WORKING_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function nowInOfficeTimezone() {
  return dayjs().tz(TIMEZONE);
}

async function getDailyReportSettings() {
  const { getSetting } = require('./settings.service');
  const reportSettings = await getSetting('daily_report_settings').catch(() => null);
  const officeTimings = await getSetting('office_timings').catch(() => null);

  return {
    cutoff: reportSettings?.cutoff || DEFAULT_CUTOFF,
    timezone: reportSettings?.timezone || TIMEZONE,
    workingDays: reportSettings?.workingDays || officeTimings?.workingDays || DEFAULT_WORKING_DAYS
  };
}

function cutoffForDate(date, cutoff) {
  return dayjs.tz(`${date} ${cutoff}`, TIMEZONE);
}

async function assertEmployeeExists(employeeId) {
  const [employee] = await query(
    `SELECT id, emp_id AS empId, name, department, role, manager_id AS managerId, status
     FROM employees
     WHERE id = :employeeId
     LIMIT 1`,
    { employeeId }
  );

  if (!employee || employee.status !== 'Active') {
    const error = new Error('Employee is inactive or unavailable.');
    error.status = 404;
    throw error;
  }
  return employee;
}

async function isReportHoliday(employeeId, date, workingDays) {
  const dayName = DAY_NAMES[dayjs.tz(date, TIMEZONE).day()];
  if (!workingDays.includes(dayName)) {
    return true;
  }

  const rows = await query(
    `SELECT id
     FROM attendance
     WHERE employee_id = :employeeId
       AND date = :date
       AND status IN ('Leave', 'Absent') -- In this project, Holiday is often not a status in attendance table
     LIMIT 1`,
    { employeeId, date }
  ).catch(() => []);

  return rows.length > 0;
}

async function getTodayStatus(employeeId) {
  const employee = await assertEmployeeExists(employeeId);
  const settings = await getDailyReportSettings();
  const now = nowInOfficeTimezone();
  const date = now.format('YYYY-MM-DD');
  const cutoff = cutoffForDate(date, settings.cutoff);
  const nowTimestamp = now.format('YYYY-MM-DD HH:mm:ss');
  const isHoliday = await isReportHoliday(employeeId, date, settings.workingDays);
  const override = await dailyReportRepository.getActiveOverride(employeeId, date, nowTimestamp);

  const report = await dailyReportRepository.findByEmployeeAndDate(employeeId, date);
  const afterCutoff = now.isAfter(cutoff);
  const canSubmit = !isHoliday && (!afterCutoff || !!override);
  let disabledReason = null;

  if (isHoliday) {
    disabledReason = 'Daily report is not required today.';
  } else if (!canSubmit) {
    disabledReason = 'Daily report submission is closed for today. Please contact your manager.';
  }

  return {
    employee,
    date,
    cutoffTime: settings.cutoff,
    timezone: settings.timezone,
    isHoliday,
    afterCutoff,
    canSubmit,
    disabledReason,
    hasReport: !!report,
    report,
    override
  };
}

async function listMyReports(employeeId, filters) {
  const page = parseInt(filters.page) || 1;
  const limit = Math.min(parseInt(filters.limit) || 20, 100);

  const result = await dailyReportRepository.findAll({
    ...filters,
    employeeId,
    page,
    limit
  });

  return {
    data: result.data,
    pagination: {
      total: result.total,
      page,
      limit,
      totalPages: Math.ceil(result.total / limit)
    }
  };
}

async function submitTodayReport(employeeId, payload) {
  const todayStatus = await getTodayStatus(employeeId);
  if (!todayStatus.canSubmit) {
    const error = new Error(todayStatus.disabledReason || 'Daily report submission is not allowed.');
    error.status = 403;
    throw error;
  }

  const employee = todayStatus.employee;
  const date = todayStatus.date;

  return transaction(async (connection) => {
    const [existingRows] = await connection.execute(
      `SELECT * FROM daily_reports
       WHERE employee_id = :employeeId AND report_date = :date
       LIMIT 1`,
      { employeeId, date }
    );
    const existing = existingRows[0] || null;

    if (existing) {
      await connection.execute(
        `UPDATE daily_reports
         SET assigned_task = :assignedTask,
             completed_work = :completedWork,
             pending_work = :pendingWork,
             manager_id = :managerId,
             status = 'Submitted',
             seen_at = NULL,
             seen_by_manager_id = NULL
         WHERE id = :id`,
       {
          id: existing.id,
          assignedTask: payload.assignedTask,
          completedWork: payload.completedWork,
          pendingWork: payload.pendingWork || '',
          managerId: employee.managerId || null
        }
      );

      const [updatedRows] = await connection.execute(
        `SELECT * FROM daily_reports WHERE id = :id LIMIT 1`,
        { id: existing.id }
      );

      await writeAudit(connection, {
        module: 'daily_report',
        entityId: existing.id,
        action: 'update',
        employeeId,
        oldValue: existing,
        newValue: updatedRows[0]
      });

      if (employee.managerId) {
        await sendNotification(
          'manager',
          employee.managerId,
          'DAILY_REPORT_UPDATED',
          `${employee.name} updated their daily report for ${date}.`,
          { reportId: existing.id, employeeId, date }
        ).catch(err => console.error('Failed to send report update notification:', err));
      }

      return dailyReportRepository.findByEmployeeAndDate(employeeId, date);
    }

    const [result] = await connection.execute(
      `INSERT INTO daily_reports
       (employee_id, manager_id, report_date, assigned_task, completed_work, pending_work)
       VALUES (:employeeId, :managerId, :date, :assignedTask, :completedWork, :pendingWork)`,
      {
        employeeId,
        managerId: employee.managerId || null,
        date,
        assignedTask: payload.assignedTask,
        completedWork: payload.completedWork,
        pendingWork: payload.pendingWork || ''
      }
    );

    const [createdRows] = await connection.execute(
      `SELECT * FROM daily_reports WHERE id = :id LIMIT 1`,
      { id: result.insertId }
    );

    await writeAudit(connection, {
      module: 'daily_report',
      entityId: result.insertId,
      action: 'create',
      employeeId,
      newValue: createdRows[0]
    });

    if (employee.managerId) {
      await sendNotification(
        'manager',
        employee.managerId,
        'DAILY_REPORT_SUBMITTED',
        `${employee.name} submitted their daily report for ${date}.`,
        { reportId: result.insertId, employeeId, date }
      ).catch(err => console.error('Failed to send report submission notification:', err));
    }

    return dailyReportRepository.findByEmployeeAndDate(employeeId, date);
  });
}

async function listManagerReports(managerId, filters) {
  const page = parseInt(filters.page) || 1;
  const limit = Math.min(parseInt(filters.limit) || 20, 100);

  const result = await dailyReportRepository.findManagerTeamReports(managerId, filters);

  return {
    data: result.data,
    pagination: {
      total: result.total,
      page,
      limit,
      totalPages: Math.ceil(result.total / limit)
    }
  };
}

async function listManagerToday(managerId) {
  const now = nowInOfficeTimezone();
  const date = now.format('YYYY-MM-DD');
  const nowTimestamp = now.format('YYYY-MM-DD HH:mm:ss');
  const data = await dailyReportRepository.findManagerTodayTeam(managerId, date, nowTimestamp);
  return { date, data };
}

async function getManagerReport(managerId, reportId) {
  return transaction(async (connection) => {
    const [rows] = await connection.execute(
      `SELECT dr.*, e.name AS employeeName, e.emp_id AS empId, e.department, e.role
       FROM daily_reports dr
       JOIN employees e ON e.id = dr.employee_id
       WHERE dr.id = :reportId
         AND dr.manager_id = :managerId
       LIMIT 1`,
      { reportId, managerId }
    );
    const existing = rows[0];

    if (!existing) {
      const error = new Error('Daily report not found or you do not have permission to view it.');
      error.status = 404;
      throw error;
    }

    if (existing.status !== 'Seen') {
      await connection.execute(
        `UPDATE daily_reports
         SET status = 'Seen',
             seen_at = CURRENT_TIMESTAMP,
             seen_by_manager_id = :managerId
         WHERE id = :reportId`,
        {
          reportId,
          managerId
        }
      );

      await writeAudit(connection, {
        module: 'daily_report',
        entityId: reportId,
        action: 'seen',
        employeeId: managerId,
        oldValue: existing,
        newValue: { status: 'Seen', seenByManagerId: managerId }
      });
    }

    return dailyReportRepository.findById(reportId);
  });
}

async function enableTodayReport(managerId, payload) {
  console.log(`[DailyReport] enableTodayReport called. managerId=${managerId}, payload=`, payload);

  const employee = await assertEmployeeExists(payload.employeeId);
  console.log(`[DailyReport] Employee found: id=${employee.id}, managerId=${employee.managerId}`);

  if (Number(employee.managerId) !== Number(managerId)) {
    console.log(`[DailyReport] Manager mismatch: employee.managerId=${employee.managerId}, managerId=${managerId}`);
    const error = new Error('You can enable reports only for employees assigned to you.');
    error.status = 403;
    throw error;
  }

  const date = payload.reportDate || nowInOfficeTimezone().format('YYYY-MM-DD');
  const enabledUntil = payload.enabledUntil || `${date} 23:59:59`;

  console.log(`[DailyReport] Enabling report for date=${date}, enabledUntil=${enabledUntil}`);

  return transaction(async (connection) => {
    // Insert or update the override entry
    await connection.execute(
      `INSERT INTO daily_report_overrides
       (employee_id, manager_id, report_date, enabled_until, reason)
       VALUES (:employeeId, :managerId, :date, :enabledUntil, :reason)
       ON DUPLICATE KEY UPDATE
         manager_id = VALUES(manager_id),
         enabled_until = VALUES(enabled_until),
         reason = VALUES(reason)`,
      {
        employeeId: payload.employeeId,
        managerId,
        date,
        enabledUntil,
        reason: payload.reason || null
      }
    );

    console.log(`[DailyReport] Override inserted/updated successfully.`);

    const [rows] = await connection.execute(
      `SELECT id, employee_id AS employeeId, manager_id AS managerId,
              report_date AS reportDate, enabled_until AS enabledUntil, reason
       FROM daily_report_overrides
       WHERE employee_id = :employeeId AND report_date = :date
       LIMIT 1`,
      { employeeId: payload.employeeId, date }
    );

    const overrideRecord = rows[0] || null;
    console.log(`[DailyReport] Override record fetched:`, overrideRecord);

    if (overrideRecord) {
      await writeAudit(connection, {
        module: 'daily_report',
        entityId: overrideRecord.id,
        action: 'enable_submission',
        employeeId: managerId,
        oldValue: null,
        newValue: overrideRecord
      });
    }

    return overrideRecord;
  });
}

async function listAdminReports(filters) {
  const page = parseInt(filters.page) || 1;
  const limit = Math.min(parseInt(filters.limit) || 20, 100);

  const result = await dailyReportRepository.findAll({
    ...filters,
    page,
    limit
  });

  return {
    data: result.data,
    pagination: {
      total: result.total,
      page,
      limit,
      totalPages: Math.ceil(result.total / limit)
    }
  };
}

async function getAdminReport(reportId) {
  const report = await dailyReportRepository.findById(reportId);
  if (!report) {
    const error = new Error('Daily report not found.');
    error.status = 404;
    throw error;
  }
  return report;
}

module.exports = {
  getTodayStatus,
  listMyReports,
  submitTodayReport,
  listManagerReports,
  listManagerToday,
  getManagerReport,
  enableTodayReport,
  listAdminReports,
  getAdminReport
};
