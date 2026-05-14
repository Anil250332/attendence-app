CREATE DATABASE IF NOT EXISTS attendance_app;
USE attendance_app;

CREATE TABLE IF NOT EXISTS employees (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  emp_id VARCHAR(30) NOT NULL,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(180) NOT NULL,
  phone VARCHAR(30),
  password_hash VARCHAR(255) NOT NULL,
  department VARCHAR(100) NOT NULL,
  role VARCHAR(80) NOT NULL,
  manager_id BIGINT UNSIGNED,
  joining_date DATE NOT NULL,
  dob DATE,
  base_salary DECIMAL(12,2) NOT NULL DEFAULT 0,
  status ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  is_paid_leave_eligible BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_employees_emp_id (emp_id),
  UNIQUE KEY uq_employees_email (email),
  CONSTRAINT fk_employees_manager
    FOREIGN KEY (manager_id) REFERENCES employees(id)
    ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS admins (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(180) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('Super Admin', 'Manager', 'HR Admin', 'Finance Admin') NOT NULL DEFAULT 'HR Admin',
  permissions JSON NOT NULL,
  status ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_admins_email (email)
);

CREATE TABLE IF NOT EXISTS attendance (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  employee_id BIGINT UNSIGNED NOT NULL,
  date DATE NOT NULL,
  check_in TIME,
  check_out TIME,
  status ENUM('Present', 'Absent', 'Late', 'WFH', 'HalfDay', 'Leave') NOT NULL,
  check_in_photo VARCHAR(255),
  check_in_location VARCHAR(255),
  check_out_photo VARCHAR(255),
  check_out_location VARCHAR(255),
  is_manual_entry BOOLEAN NOT NULL DEFAULT FALSE,
  manual_entry_reason TEXT,
  admin_id BIGINT UNSIGNED,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_attendance_employee_date (employee_id, date),
  KEY idx_attendance_date (date),
  CONSTRAINT fk_attendance_employee
    FOREIGN KEY (employee_id) REFERENCES employees(id)
    ON DELETE RESTRICT,
  CONSTRAINT fk_attendance_admin
    FOREIGN KEY (admin_id) REFERENCES admins(id)
    ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS leave_requests (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  employee_id BIGINT UNSIGNED NOT NULL,
  type ENUM('Sick', 'Annual', 'Casual') NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  total_days INT NOT NULL,
  reason TEXT NOT NULL,
  manager_status ENUM('Pending', 'Approved', 'Rejected') NOT NULL DEFAULT 'Pending',
  admin_status ENUM('Pending', 'Approved', 'Rejected') NOT NULL DEFAULT 'Pending',
  rejection_reason TEXT,
  reviewed_by_admin_id BIGINT UNSIGNED,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_leave_admin_status (admin_status),
  CONSTRAINT fk_leave_employee
    FOREIGN KEY (employee_id) REFERENCES employees(id)
    ON DELETE RESTRICT,
  CONSTRAINT fk_leave_admin
    FOREIGN KEY (reviewed_by_admin_id) REFERENCES admins(id)
    ON DELETE SET NULL,
  CONSTRAINT chk_leave_dates CHECK (end_date >= start_date),
  CONSTRAINT chk_leave_total_days CHECK (total_days > 0)
);

CREATE TABLE IF NOT EXISTS salaries (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  employee_id BIGINT UNSIGNED NOT NULL,
  month TINYINT UNSIGNED NOT NULL,
  year SMALLINT UNSIGNED NOT NULL,
  base_salary DECIMAL(12,2) NOT NULL,
  total_present INT NOT NULL DEFAULT 0,
  total_leaves INT NOT NULL DEFAULT 0,
  unpaid_leaves INT NOT NULL DEFAULT 0,
  deductions DECIMAL(12,2) NOT NULL DEFAULT 0,
  final_salary DECIMAL(12,2) NOT NULL DEFAULT 0,
  status ENUM('Pending', 'Processed', 'Paid') NOT NULL DEFAULT 'Processed',
  processed_by_admin_id BIGINT UNSIGNED,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_salary_employee_period (employee_id, month, year),
  CONSTRAINT fk_salary_employee
    FOREIGN KEY (employee_id) REFERENCES employees(id)
    ON DELETE RESTRICT,
  CONSTRAINT fk_salary_admin
    FOREIGN KEY (processed_by_admin_id) REFERENCES admins(id)
    ON DELETE SET NULL,
  CONSTRAINT chk_salary_month CHECK (month BETWEEN 1 AND 12)
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  module VARCHAR(80) NOT NULL,
  entity_id BIGINT UNSIGNED NOT NULL,
  action VARCHAR(80) NOT NULL,
  admin_id BIGINT UNSIGNED,
  employee_id BIGINT UNSIGNED,
  old_value JSON,
  new_value JSON,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_audit_module_entity (module, entity_id),
  KEY idx_audit_employee (employee_id),
  CONSTRAINT fk_audit_admin
    FOREIGN KEY (admin_id) REFERENCES admins(id)
    ON DELETE SET NULL
);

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
);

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
);

INSERT INTO admins (name, email, password_hash, role, permissions)
SELECT
  'Super Admin',
  'admin@example.com',
  '$2a$10$wY4s/pKr8icXHXdPLjuvkOu80woI/ikLMds.2UrAz0tj2Jw8kILmm',
  'Super Admin',
  JSON_ARRAY('employees', 'attendance', 'leaves', 'salary', 'admins', 'reports')
WHERE NOT EXISTS (
  SELECT 1 FROM admins WHERE email = 'admin@example.com'
);

CREATE TABLE IF NOT EXISTS settings (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  key_name VARCHAR(100) NOT NULL,
  value_json JSON NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_settings_key (key_name)
);

-- Seed initial settings
INSERT IGNORE INTO settings (key_name, value_json) VALUES 
('office_timings', '{"open": "09:00", "close": "18:00"}'),
('office_location', '{"latitude": 0, "longitude": 0, "radius": 500}'),
('leave_types', '["Sick", "Casual"]');
