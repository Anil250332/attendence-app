const { query } = require('./db');
const { env } = require('./env');
const fs = require('fs');
const path = require('path');

async function initializeSchemaIfMissing() {
  try {
    const tables = await query(
      `SELECT COUNT(*) AS total
       FROM INFORMATION_SCHEMA.TABLES
       WHERE TABLE_SCHEMA = :database
         AND TABLE_NAME = 'admins'`,
      { database: env.db.database }
    );

    if (Number(tables[0]?.total || 0) === 0) {
      console.log('[DB] Core tables missing. Initializing database schema...');
      const schemaPath = path.join(__dirname, '../../database/schema.sql');
      const schemaSql = fs.readFileSync(schemaPath, 'utf8');
      
      const cleanSql = schemaSql
        .split('\n')
        .filter(line => !line.trim().startsWith('--'))
        .join('\n');

      const statements = cleanSql
        .split(';')
        .map(stmt => stmt.trim())
        .filter(stmt => {
          if (!stmt) return false;
          const upper = stmt.toUpperCase();
          if (upper.startsWith('CREATE DATABASE') || upper.startsWith('USE ')) {
            return false;
          }
          return true;
        });

      for (const statement of statements) {
        await query(statement);
      }
      console.log('[DB] Database schema initialized successfully');
    }
  } catch (err) {
    console.error('[DB] Error initializing schema:', err);
    throw err;
  }
}

async function ensureAuditEmployeeColumn() {
  try {
    const rows = await query(
      `SELECT COUNT(*) AS total
       FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = :database
         AND TABLE_NAME = 'audit_logs'
         AND COLUMN_NAME = 'employee_id'`,
      { database: env.db.database }
    );

    if (Number(rows[0]?.total || 0) === 0) {
      await query(`
        ALTER TABLE audit_logs
        ADD COLUMN employee_id BIGINT UNSIGNED NULL AFTER admin_id,
        ADD KEY idx_audit_employee (employee_id)
      `);
      console.log('[DB] Audit employee_id column initialized');
    }
  } catch (err) {
    console.error('[DB] Error ensuring audit employee_id column:', err);
  }
}

async function initNotificationsTable() {
  try {
    await query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NULL,
        targetRole ENUM('admin', 'user', 'manager') NOT NULL,
        type VARCHAR(50) NOT NULL,
        message TEXT NOT NULL,
        data JSON NULL,
        isRead BOOLEAN DEFAULT FALSE,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('[DB] Notifications table initialized');
  } catch (err) {
    console.error('[DB] Error initializing notifications table:', err);
  }
}

async function initDailyReportTables() {
  try {
    await query(`
      CREATE TABLE IF NOT EXISTS daily_report_overrides (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        employee_id BIGINT UNSIGNED NOT NULL,
        manager_id BIGINT UNSIGNED NOT NULL,
        report_date DATE NOT NULL,
        enabled_until DATETIME NOT NULL,
        reason TEXT,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_daily_report_override_employee_date (employee_id, report_date),
        KEY idx_daily_report_override_manager_date (manager_id, report_date),
        CONSTRAINT fk_daily_report_override_employee
          FOREIGN KEY (employee_id) REFERENCES employees(id)
          ON DELETE CASCADE,
        CONSTRAINT fk_daily_report_override_manager
          FOREIGN KEY (manager_id) REFERENCES employees(id)
          ON DELETE CASCADE
      )
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS daily_reports (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        employee_id BIGINT UNSIGNED NOT NULL,
        manager_id BIGINT UNSIGNED,
        report_date DATE NOT NULL,
        assigned_task TEXT NOT NULL,
        completed_work TEXT NOT NULL,
        pending_work TEXT NOT NULL,
        status ENUM('Submitted', 'Seen') NOT NULL DEFAULT 'Submitted',
        seen_at TIMESTAMP NULL,
        seen_by_manager_id BIGINT UNSIGNED NULL,
        submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_daily_reports_employee_date (employee_id, report_date),
        KEY idx_daily_reports_manager_date (manager_id, report_date),
        KEY idx_daily_reports_date_status (report_date, status),
        CONSTRAINT fk_daily_reports_employee
          FOREIGN KEY (employee_id) REFERENCES employees(id)
          ON DELETE CASCADE,
        CONSTRAINT fk_daily_reports_manager
          FOREIGN KEY (manager_id) REFERENCES employees(id)
          ON DELETE SET NULL,
        CONSTRAINT fk_daily_reports_seen_by_manager
          FOREIGN KEY (seen_by_manager_id) REFERENCES employees(id)
          ON DELETE SET NULL
      )
    `);

    await ensureReportsPermission();
    console.log('[DB] Daily report tables initialized');
  } catch (err) {
    console.error('[DB] Error initializing daily report tables:', err);
  }
}

async function ensureReportsPermission() {
  try {
    // Add 'reports' to Super Admin permissions if missing
    await query(`
      UPDATE admins 
      SET permissions = JSON_ARRAY_APPEND(permissions, '$', 'reports')
      WHERE role = 'Super Admin' 
        AND NOT JSON_CONTAINS(permissions, '"reports"')
    `);
  } catch (err) {
    console.error('[DB] Error ensuring reports permission:', err);
  }
}

async function ensurePushTokenColumn() {
  try {
    const rows = await query(
      `SELECT COUNT(*) AS total
       FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = :database
         AND TABLE_NAME = 'employees'
         AND COLUMN_NAME = 'push_token'`,
      { database: env.db.database }
    );

    if (Number(rows[0]?.total || 0) === 0) {
      await query(`
        ALTER TABLE employees
        ADD COLUMN push_token VARCHAR(255) NULL
      `);
      console.log('[DB] Employees push_token column initialized');
    }
  } catch (err) {
    console.error('[DB] Error ensuring employees push_token column:', err);
  }
}

async function ensureSalaryAdjustmentColumns() {
  try {
    const rows = await query(
      `SELECT COUNT(*) AS total
       FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = :database
         AND TABLE_NAME = 'salaries'
         AND COLUMN_NAME = 'adjustment_amount'`,
      { database: env.db.database }
    );

    if (Number(rows[0]?.total || 0) === 0) {
      await query(`
        ALTER TABLE salaries 
        ADD COLUMN adjustment_review TEXT, 
        ADD COLUMN adjustment_amount DECIMAL(10,2)
      `);
      console.log('[DB] Salaries adjustment columns initialized');
    }
  } catch (err) {
    console.error('[DB] Error ensuring salaries adjustment columns:', err);
  }
}

module.exports = { 
  initializeSchemaIfMissing,
  ensureAuditEmployeeColumn, 
  initNotificationsTable, 
  initDailyReportTables,
  ensurePushTokenColumn,
  ensureSalaryAdjustmentColumns
};

