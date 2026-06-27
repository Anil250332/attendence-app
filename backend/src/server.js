const { createApp } = require('./app');
const { env } = require('./config/env');
const { testConnection } = require('./config/db');
const { initSocket } = require('./services/socket.service');

async function start() {
  await testConnection();
  const { 
    initializeSchemaIfMissing,
    ensureAuditEmployeeColumn, 
    initNotificationsTable, 
    initDailyReportTables,
    ensurePushTokenColumn,
    ensureSalaryAdjustmentColumns
  } = require('./config/init-db');
  await initializeSchemaIfMissing();
  await ensureAuditEmployeeColumn();
  await initNotificationsTable();
  await initDailyReportTables();
  await ensurePushTokenColumn();
  await ensureSalaryAdjustmentColumns();

  const app = createApp();
  const server = app.listen(env.port, '0.0.0.0', () => {
    console.log(`Attendance backend running on port ${env.port} and listening on 0.0.0.0`);
  });

  // Initialize Socket.io
  initSocket(server);

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`\x1b[31mError: Port ${env.port} is already in use.\x1b[0m`);
      console.error(`Please kill the process using port ${env.port} or wait a few seconds and try again.`);
      process.exit(1);
    } else {
      throw error;
    }
  });
}

start().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
