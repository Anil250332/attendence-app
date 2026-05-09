const { query } = require('../src/config/db');

async function migrate() {
  console.log('Starting Phase 2 Database Optimization...');
  try {
    // Leave Requests
    await query('CREATE INDEX IF NOT EXISTS idx_leaves_emp_id ON leave_requests(employee_id)');
    await query('CREATE INDEX IF NOT EXISTS idx_leaves_status ON leave_requests(admin_status)');
    await query('CREATE INDEX IF NOT EXISTS idx_leaves_dates ON leave_requests(start_date, end_date)');

    // Notifications
    await query('CREATE INDEX IF NOT EXISTS idx_notif_user_id ON notifications(userId)');
    await query('CREATE INDEX IF NOT EXISTS idx_notif_read ON notifications(isRead)');

    // Daily Reports
    await query('CREATE INDEX IF NOT EXISTS idx_reports_emp_id ON daily_reports(employee_id)');
    await query('CREATE INDEX IF NOT EXISTS idx_reports_date ON daily_reports(report_date)');
    
    console.log('Phase 2 Database Optimization Complete!');
  } catch (error) {
    console.log('Some indexes might already exist or the syntax is not supported.');
    console.error(error.message);
  } finally {
    process.exit(0);
  }
}

migrate();
