const { query } = require('../src/config/db');

async function initDB() {
  try {
    await query(`
      CREATE TABLE IF NOT EXISTS password_resets (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(255) NOT NULL,
        otp VARCHAR(10) NOT NULL,
        expires_at DATETIME NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('password_resets table ensured.');
    process.exit(0);
  } catch (error) {
    console.error('Error initializing table:', error);
    process.exit(1);
  }
}

initDB();
