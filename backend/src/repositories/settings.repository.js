const { query } = require('../config/db');

async function getSetting(key) {
  const rows = await query(
    `SELECT value_json FROM settings WHERE key_name = :key LIMIT 1`,
    { key }
  );
  if (!rows || rows.length === 0) return null;
  const val = rows[0].value_json;
  return typeof val === 'string' ? JSON.parse(val) : val;
}

async function getAllSettings() {
  const rows = await query(`SELECT key_name, value_json FROM settings`);
  const settings = {};
  rows.forEach(row => {
    let val = row.value_json;
    settings[row.key_name] = typeof val === 'string' ? JSON.parse(val) : val;
  });
  return settings;
}

async function updateSetting(key, value, connection = null) {
  const finalValue = typeof value === 'object' ? JSON.stringify(value) : value;
  const sql = `INSERT INTO settings (key_name, value_json)
     VALUES (:key, :value)
     ON DUPLICATE KEY UPDATE value_json = :value`;
  const params = { key, value: finalValue };

  if (connection) {
    return connection.execute(sql, params);
  }
  return query(sql, params);
}


module.exports = {
  getSetting,
  getAllSettings,
  updateSetting
};
