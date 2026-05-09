const { query } = require('../src/config/db');

async function fixRoles() {
  try {
    console.log('Updating admin roles ENUM in database...');
    
    // MySQL Alter command to expand ENUM values
    await query(`
      ALTER TABLE admins 
      MODIFY COLUMN role ENUM('Super Admin', 'Manager', 'HR Admin', 'Finance Admin') NOT NULL DEFAULT 'HR Admin'
    `);

    console.log('✅ Success: Admin roles updated to include HR Admin and Finance Admin.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error updating roles:', error.message);
    process.exit(1);
  }
}

fixRoles();
