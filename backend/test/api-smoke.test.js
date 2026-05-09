const assert = require('node:assert/strict');
const { before, test } = require('node:test');
const { Readable, Writable } = require('node:stream');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const { env } = require('../src/config/env');

let app;
let token;

function mockModule(modulePath, exportsValue) {
  const resolved = require.resolve(modulePath);
  require.cache[resolved] = {
    id: resolved,
    filename: resolved,
    loaded: true,
    exports: exportsValue
  };
}

function api(method, path, body, useToken = true) {
  const payload = body === undefined ? '' : JSON.stringify(body);
  const req = new Readable({
    read() {
      this.push(payload);
      this.push(null);
    }
  });
  req.method = method;
  req.url = path;
  req.originalUrl = path;
  req.headers = {
    host: 'localhost',
    'content-type': 'application/json',
    'content-length': Buffer.byteLength(payload)
  };

  if (useToken && token) {
    req.headers.authorization = `Bearer ${token}`;
  }

  const chunks = [];
  const headers = {};
  const res = new Writable({
    write(chunk, encoding, callback) {
      chunks.push(Buffer.from(chunk));
      callback();
    }
  });

  res.statusCode = 200;
  res.headersSent = false;
  res.setHeader = (name, value) => {
    headers[name.toLowerCase()] = value;
  };
  res.getHeader = (name) => headers[name.toLowerCase()];
  res.getHeaders = () => headers;
  res.removeHeader = (name) => {
    delete headers[name.toLowerCase()];
  };
  res.writeHead = (statusCode, reasonOrHeaders, maybeHeaders) => {
    res.statusCode = statusCode;
    const values = typeof reasonOrHeaders === 'object' ? reasonOrHeaders : maybeHeaders;
    Object.entries(values || {}).forEach(([name, value]) => res.setHeader(name, value));
    res.headersSent = true;
  };
  const originalEnd = res.end.bind(res);
  res.end = (chunk, encoding, callback) => {
    if (chunk) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
    }
    res.headersSent = true;
    return originalEnd(null, null, callback);
  };

  return new Promise((resolve, reject) => {
    res.on('finish', () => {
      const buffer = Buffer.concat(chunks);
      const contentType = String(headers['content-type'] || '');
      let responseBody = buffer;
      if (contentType.includes('application/json') && buffer.length) {
        responseBody = JSON.parse(buffer.toString('utf8'));
      }

      resolve({
        status: res.statusCode,
        body: responseBody,
        headers,
        buffer
      });
    });
    res.on('error', reject);
    app(req, res);
  });
}

before(async () => {
  const passwordHash = await bcrypt.hash('Password@123', 4);

  mockModule('../src/config/db', {
    query: async (sql) => {
      if (sql.includes('FROM admins')) {
        return [
          {
            id: 1,
            name: 'Super Admin',
            email: 'admin@example.com',
            password_hash: passwordHash,
            role: 'Super Admin',
            permissions: ['employees', 'attendance', 'leaves', 'salary', 'admins'],
            status: 'Active'
          }
        ];
      }
      return [];
    },
    transaction: async (callback) => callback({ execute: async () => [[], []] }),
    testConnection: async () => {}
  });

  mockModule('../src/services/admin.service', {
    listAdmins: async () => [{ id: 1, name: 'Super Admin', email: 'admin@example.com' }],
    createAdmin: async (payload) => ({ id: 2, ...payload, password: undefined })
  });

  mockModule('../src/services/employee.service', {
    listEmployees: async () => [{ id: 1, empId: 'EMP001', name: 'Asha Kumar' }],
    createEmployee: async (payload) => ({ id: 1, ...payload, password: undefined }),
    updateEmployee: async (id, payload) => ({ id: Number(id), ...payload }),
    deactivateEmployee: async (id) => ({ id: Number(id), status: 'Inactive' })
  });

  mockModule('../src/services/attendance.service', {
    listAttendance: async () => ({ date: '2026-05-03', stats: { Present: 1 }, logs: [] }),
    manualEntry: async (payload, adminId) => ({ id: 1, adminId, ...payload }),
    updateAttendance: async (id, payload, adminId) => ({ id: Number(id), adminId, ...payload }),
    trendStats: async () => [{ date: '2026-05-03', present: 1, absent: 0, late: 0 }]
  });

  mockModule('../src/services/leave.service', {
    listLeaves: async () => [{ id: 1, employeeId: 1, adminStatus: 'Pending' }],
    createLeave: async (payload) => ({ id: 1, totalDays: 2, ...payload }),
    updateStatus: async (id, payload, adminId) => ({ id: Number(id), adminId, ...payload }),
    monthlySummary: async () => [{ employeeId: 1, totalLeaves: 2 }]
  });

  mockModule('../src/services/salary.service', {
    calculateSalary: async (payload, adminId) => [{ id: 1, adminId, ...payload, status: 'Processed' }],
    getPayslip: async (filters) => ({
      id: 1,
      empId: 'EMP001',
      employeeName: 'Asha Kumar',
      ...filters,
      baseSalary: 60000,
      finalSalary: 58000,
      status: 'Processed'
    }),
    renderPayslipPdf: async () => Buffer.from('%PDF-1.3\n'),
    updateStatus: async (payload, adminId) => ({ id: payload.salaryId, adminId, status: payload.status })
  });

  const { createApp } = require('../src/app');
  app = createApp();
});

test('health endpoint works without auth', async () => {
  const response = await api('GET', '/health', undefined, false);
  assert.equal(response.status, 200);
  assert.equal(response.body.status, 'ok');
});

test('admin login returns a JWT token', async () => {
  const response = await api(
    'POST',
    '/api/auth/login',
    { email: 'admin@example.com', password: 'Password@123' },
    false
  );

  assert.equal(response.status, 200);
  assert.ok(response.body.data.token);
  token = response.body.data.token;

  const decoded = jwt.verify(token, env.jwtSecret);
  assert.equal(decoded.role, 'Super Admin');
});

test('admins endpoints work', async () => {
  let response = await api('GET', '/api/admins');
  assert.equal(response.status, 200);
  assert.equal(response.body.data[0].email, 'admin@example.com');

  response = await api('POST', '/api/admins', {
    name: 'Leave Manager',
    email: 'leave.manager@example.com',
    password: 'Password@123',
    role: 'Manager',
    permissions: ['leaves']
  });
  assert.equal(response.status, 201);
});

test('employee endpoints work', async () => {
  let response = await api('GET', '/api/employees?status=Active&search=EMP001');
  assert.equal(response.status, 200);

  response = await api('POST', '/api/employees', {
    emp_id: 'EMP001',
    name: 'Asha Kumar',
    email: 'asha@example.com',
    password: 'Password@123',
    department: 'Engineering',
    role: 'Developer',
    joining_date: '2026-05-03',
    base_salary: 60000
  });
  assert.equal(response.status, 201);

  response = await api('PUT', '/api/employees/1', { phone: '9999999999', status: 'Active' });
  assert.equal(response.status, 200);

  response = await api('DELETE', '/api/employees/1');
  assert.equal(response.status, 200);
  assert.equal(response.body.data.status, 'Inactive');
});

test('attendance endpoints work', async () => {
  let response = await api('GET', '/api/attendance?date=2026-05-03');
  assert.equal(response.status, 200);

  response = await api('GET', '/api/attendance/stats?days=7');
  assert.equal(response.status, 200);

  response = await api('POST', '/api/attendance/manual', {
    employeeId: 1,
    date: '2026-05-03',
    checkIn: '09:45',
    checkOut: '18:00',
    status: 'Present',
    manualEntryReason: 'Device offline'
  });
  assert.equal(response.status, 201);

  response = await api('PATCH', '/api/attendance/1', {
    checkIn: '09:20',
    status: 'Present',
    manualEntryReason: 'Correction'
  });
  assert.equal(response.status, 200);
});

test('leave endpoints work', async () => {
  let response = await api('GET', '/api/leaves?adminStatus=Pending');
  assert.equal(response.status, 200);

  response = await api('POST', '/api/leaves', {
    employeeId: 1,
    type: 'Sick',
    startDate: '2026-05-04',
    endDate: '2026-05-05',
    reason: 'Fever'
  });
  assert.equal(response.status, 201);

  response = await api('PATCH', '/api/leaves/1/status', {
    adminStatus: 'Rejected',
    rejectionReason: 'Insufficient balance'
  });
  assert.equal(response.status, 200);

  response = await api('GET', '/api/leaves/summary?month=5&year=2026');
  assert.equal(response.status, 200);
});

test('salary endpoints work', async () => {
  let response = await api('POST', '/api/salary/calculate', {
    employeeId: 1,
    month: 5,
    year: 2026
  });
  assert.equal(response.status, 201);

  response = await api('GET', '/api/salary/payslip?employeeId=1&month=5&year=2026');
  assert.equal(response.status, 200);

  response = await api('GET', '/api/salary/payslip?employeeId=1&month=5&year=2026&format=pdf');
  assert.equal(response.status, 200);
  assert.match(response.headers['content-type'], /application\/pdf/);

  response = await api('PATCH', '/api/salary/update-status', {
    salaryId: 1,
    status: 'Paid'
  });
  assert.equal(response.status, 200);
});

test('validation catches invalid requests', async () => {
  const response = await api('POST', '/api/leaves/1/status', {
    adminStatus: 'Rejected'
  });

  assert.equal(response.status, 404);
});
