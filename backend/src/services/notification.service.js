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

  // Send Push Notification if target has a token
  if (targetId && (targetType === 'manager' || targetType === 'user')) {
    try {
      const rows = await query(
        `SELECT push_token FROM employees WHERE id = :id LIMIT 1`,
        { id: targetId }
      );
      const pushToken = rows[0]?.push_token;
      
      if (pushToken && (pushToken.startsWith('ExponentPushToken[') || pushToken.startsWith('ExpoPushToken['))) {
        console.log(`[Notification] Sending Push Notification to token: ${pushToken}`);
        
        // Fire-and-forget push delivery
        fetch('https://exp.host/--/api/v2/push/send', {
          method: 'POST',
          headers: {
            'Accept': 'application/json',
            'Accept-Encoding': 'gzip, deflate',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            to: pushToken,
            sound: 'default',
            title: 'Adryter 🚀',
            body: message,
            data: data,
          }),
        }).then(res => res.json())
          .then(resData => {
            console.log('[Notification] Push API Response:', resData);
          })
          .catch(pushErr => {
            console.error('[Notification] Error calling Push API:', pushErr);
          });
      }
    } catch (err) {
      console.error('[Notification] Error fetching push token:', err);
    }
  }

  switch (targetType) {
    case 'admin':
      console.log(`[Notification] Emitting to Admin Room`);
      notifyAdmins('notification', payload);
      break;
    case 'manager':
      console.log(`[Notification] Emitting to Manager (ID: ${targetId})`);

      notifyUser(targetId, 'notification', payload);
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
