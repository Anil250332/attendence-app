const compression = require('compression');
const cors = require('cors');
const express = require('express');
const helmet = require('helmet');

const adminRoutes = require('./routes/admin.routes');
const attendanceRoutes = require('./routes/attendance.routes');
const authRoutes = require('./routes/auth.routes');
const employeeRoutes = require('./routes/employee.routes');
const leaveRoutes = require('./routes/leave.routes');
const salaryRoutes = require('./routes/salary.routes');
const meRoutes = require('./routes/me.routes');
const auditRoutes = require('./routes/audit.routes');
const settingsRoutes = require('./routes/settings.routes');
const reportRoutes = require('./routes/report.routes');
const notificationRoutes = require('./routes/notification.routes');
const dailyReportRoutes = require('./routes/daily-report.routes');
const { errorHandler, notFoundHandler } = require('./middleware/error.middleware');

function createApp() {
  const app = express();

  const { env } = require('./config/env');
  if (env.isProduction) {
    app.set('trust proxy', 1);
  }

  // Request logger for debugging server deployment
  app.use((req, res, next) => {
    console.log(`[REQUEST] ${req.method} ${req.url} - Origin: ${req.get('origin')}`);
    next();
  });

  app.use(compression()); // Standard Senior Dev Optimization
  app.use(helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: false,
  }));
  
  const allowedOrigins = [
    'http://localhost:5173',
    'http://localhost:52173',
    'https://app.adryter.in',
    'https://app.adryter.in/'
  ];

  // Robust Custom CORS Middleware to handle all headers and preflight requests
  app.use((req, res, next) => {
    const origin = req.get('origin');
    const isLocalhost = origin && (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:'));
    if (!origin || isLocalhost || allowedOrigins.includes(origin) || allowedOrigins.includes(origin + '/')) {
      res.setHeader('Access-Control-Allow-Origin', origin || '*');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'X-Requested-With, content-type, Authorization');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    
    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }
    next();
  });
  app.use(express.json({ limit: '10mb' })); // Increased limit
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));
  app.use('/api/uploads', express.static('uploads'));

  app.get('/api', (req, res) => {
    res.json({ success: true, message: 'Welcome to the Attendance API' });
  });

  app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/api/status', (req, res) => {
    res.json({ 
      success: true, 
      message: 'Backend is running successfully',
      timestamp: new Date().toISOString()
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/admins', adminRoutes);
  app.use('/api/employees', employeeRoutes);
  app.use('/api/attendance', attendanceRoutes);
  app.use('/api/leaves', leaveRoutes);
  app.use('/api/salary', salaryRoutes);
  app.use('/api/me', meRoutes);
  app.use('/api/audit-logs', auditRoutes);
  app.use('/api/settings', settingsRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/daily-reports', dailyReportRoutes);
  app.use('/api/notifications', notificationRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
