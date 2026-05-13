const { query } = require('../config/db');

const getNotifications = async (req, res) => {
  try {
    const { id, role } = req.user;
    const normalizedRole = role?.toLowerCase();
    
    // Admins get notifications targetRole='admin'
    // Managers get notifications targetRole='manager' and userId=req.user.id
    // Users get notifications targetRole='user' and userId=req.user.id
    
    const { unreadOnly, all } = req.query;
    const filterRead = (all === 'true') ? '' : 'AND isRead = FALSE';

    let sql = `
      SELECT * FROM notifications 
      WHERE 1=1 
      ${filterRead}
      AND (
        (targetRole = 'admin' AND (:role = 'admin' OR :role = 'super admin'))
        OR (userId = :id)
      )
      ORDER BY createdAt DESC
      LIMIT 50
    `;
    
    console.log(`[Notification Controller] Fetching for UserID: ${id}, Role: ${normalizedRole}, All: ${all}`);
    const notifications = await query(sql, { id, role: normalizedRole });
    console.log(`[Notification Controller] Found ${notifications.length} notifications`);
    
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

    console.log(`[Notification Controller] Marking all as read for UserID: ${id}, Role: ${normalizedRole}`);
    const result = await query(sql, { id, role: normalizedRole });
    console.log(`[Notification Controller] Affected rows: ${result.affectedRows}`);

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
