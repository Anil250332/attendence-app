const { query } = require('../src/config/db');

async function check() {
  try {
    console.log('--- Employees Roles ---');
    const emps = await query('SELECT id, name, role FROM employees LIMIT 10');
    console.table(emps);

    console.log('\n--- Notifications Content ---');
    const notifs = await query('SELECT * FROM notifications ORDER BY createdAt DESC LIMIT 10');
    console.table(notifs);
    
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

check();
