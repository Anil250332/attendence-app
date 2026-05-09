const { query } = require('../src/config/db');

async function migrate() {
  console.log('Starting Database Optimization...');
  try {
    await query('CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(date)');
    await query('CREATE INDEX IF NOT EXISTS idx_attendance_emp_id ON attendance(employee_id)');
    await query('CREATE INDEX IF NOT EXISTS idx_attendance_status ON attendance(status)');
    await query('CREATE INDEX IF NOT EXISTS idx_employees_status ON employees(status)');
    await query('CREATE INDEX IF NOT EXISTS idx_employees_name ON employees(name)');
    console.log('Database Optimization Complete! Indexes added successfully.');
  } catch (error) {
    // If IF NOT EXISTS is not supported in the MySQL version, we catch and log
    console.log('Some indexes might already exist or the syntax is not supported.');
    console.error(error.message);
  } finally {
    process.exit(0);
  }
}

migrate();
