const { query } = require('./src/config/db');

async function upgradeSchema() {
  try {
    await query('ALTER TABLE employees ADD COLUMN is_paid_leave_eligible TINYINT(1) DEFAULT 1 AFTER status');
    console.log('Column is_paid_leave_eligible added successfully.');
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

upgradeSchema();
