const { query } = require('../config/db');

const getNotifications = async (req, res) => {
  try {
    const { id, role } = req.user;
    const normalizedRole = role?.toLowerCase();
    
    // Admins get notifications targetRole='admin'
    // Managers get notifications targetRole='manager' and userId=req.user.id
    // Users get notifications targetRole='user' and userId=req.user.id
    
    let sql = `
      SELECT * FROM notifications 
      WHERE (
        (targetRole = 'admin' AND (:role = 'admin' OR :role = 'super admin'))
        OR (userId = :id) -- This covers both 'user' and 'manager' specific notifications
      )
      ORDER BY createdAt DESC
      LIMIT 50
    `;
    
    console.log(`[Notification Controller] Fetching for UserID: ${id}, Role: ${normalizedRole}`);
    const notifications = await query(sql, { id, role: normalizedRole });
    
    res.json({ success: true, data: notifications });
  } catch (error) {
    console.error('[Notification Controller] Error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const markAllAsRead = async (req, res) => {
  try {
    const { id, role } = req.user;
    const normalizedRole = role?.toLowerCase();

    let sql = `
      UPDATE notifications 
      SET isRead = TRUE 
      WHERE isRead = FALSE 
      AND (
        (targetRole = 'admin' AND (:role = 'admin' OR :role = 'super admin'))
        OR (targetRole = 'manager' AND userId = :id AND :role = 'manager')
        OR (targetRole = 'user' AND userId = :id AND :role = 'employee')
      )
    `;

    await query(sql, { id, role: normalizedRole });

    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    console.error('[Notification Controller] Error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const markAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    await query('UPDATE notifications SET isRead = TRUE WHERE id = ?', [id]);
    res.json({ success: true, message: 'Notification marked as read' });
  } catch (error) {
    console.error('[Notification Controller] Error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead
};
