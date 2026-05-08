const auditRepository = require('../repositories/audit.repository');

async function writeAudit(connection, { module, entityId, action, adminId, employeeId, oldValue, newValue }) {
  await connection.execute(
    `INSERT INTO audit_logs (module, entity_id, action, admin_id, employee_id, old_value, new_value)
     VALUES (:module, :entityId, :action, :adminId, :employeeId, :oldValue, :newValue)`,
    {
      module,
      entityId,
      action,
      adminId: adminId || null,
      employeeId: employeeId || null,
      oldValue: JSON.stringify(oldValue || null),
      newValue: JSON.stringify(newValue || null)
    }
  );
}

async function getLogs(filters) {
  const [logs, total] = await Promise.all([
    auditRepository.listLogs(filters),
    auditRepository.countLogs(filters)
  ]);
  return { logs, total };
}

module.exports = { 
  writeAudit,
  getLogs
};
