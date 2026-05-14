const { notifyUser, notifyAdmins, notifySpecificManager } = require('./socket.service');

const NotificationTypes = {
  ATTENDANCE_MARKED: 'ATTENDANCE_MARKED',
  LEAVE_APPLIED: 'LEAVE_APPLIED',
  LEAVE_APPROVED: 'LEAVE_APPROVED',
  LEAVE_REJECTED: 'LEAVE_REJECTED',
  CHECK_IN: 'CHECK_IN',
  CHECK_OUT: 'CHECK_OUT',
  DAILY_REPORT_SUBMITTED: 'DAILY_REPORT_SUBMITTED',
  DAILY_REPORT_UPDATED: 'DAILY_REPORT_UPDATED'
};

const { query } = require('../config/db');

const sendNotification = async (targetType, targetId, type, message, data = {}) => {
  console.log(`[Notification] Sending to ${targetType} (ID: ${targetId || 'All'}): ${message}`);
  
  // Save to Database
  try {
    await query(`
      INSERT INTO notifications (userId, targetRole, type, message, data)
      VALUES (:userId, :targetRole, :type, :message, :data)
    `, {
      userId: targetId || null,
      targetRole: targetType,
      type: type,
      message: message,
      data: JSON.stringify(data)
    });
  } catch (err) {
    console.error('[Notification] Error saving to DB:', err);
  }

  const payload = {
    type,
    message,
    data,
    timestamp: new Date()
  };

  switch (targetType) {
    case 'admin':
      console.log(`[Notification] Emitting to Admin Room`);
      notifyAdmins('notification', payload);
      break;
    case 'manager':
      console.log(`[Notification] Emitting to Manager (ID: ${targetId})`);
      // Managers are also users, and notifyUser handles the user_{id} room
      notifyUser(targetId, 'notification', payload);
      // Also try specific manager room as backup
      notifySpecificManager(targetId, 'notification', payload);
      break;
    case 'user':
      console.log(`[Notification] Emitting to User (ID: ${targetId})`);
      notifyUser(targetId, 'notification', payload);
      break;
    default:
      console.warn('Unknown target type for notification:', targetType);
  }
};

module.exports = {
  NotificationTypes,
  sendNotification
};
