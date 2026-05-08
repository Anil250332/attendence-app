const settingsRepository = require('../repositories/settings.repository');
const { writeAudit } = require('./audit.service');
const { transaction } = require('../config/db');

async function getSettings() {
  return settingsRepository.getAllSettings();
}

async function getSetting(key) {
  return settingsRepository.getSetting(key);
}


async function updateSettings(settingsObject, adminId) {
  return transaction(async (connection) => {
    const oldSettings = await settingsRepository.getAllSettings();
    
    const promises = Object.entries(settingsObject).map(([key, value]) => {
      return settingsRepository.updateSetting(key, value, connection);
    });
    await Promise.all(promises);

    await writeAudit(connection, {
      module: 'settings',
      entityId: 0,
      action: 'update_settings',
      adminId,
      oldValue: oldSettings,
      newValue: settingsObject
    });

    return { message: 'Settings updated successfully.' };
  });
}

module.exports = {
  getSettings,
  getSetting,
  updateSettings
};

