const { query } = require('./src/config/db');
async function update() {
  try {
    await query("ALTER TABLE salaries ADD COLUMN adjustment_review TEXT, ADD COLUMN adjustment_amount DECIMAL(10,2)");
    console.log("Columns added successfully");
    process.exit(0);
  } catch (e) {
    if (e.code === 'ER_DUP_COLUMN_NAME') {
        console.log("Columns already exist");
        process.exit(0);
    }
    console.error(e);
    process.exit(1);
  }
}
update();
