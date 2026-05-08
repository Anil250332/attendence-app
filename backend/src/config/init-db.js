const { query } = require('./db');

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

module.exports = { initNotificationsTable };
