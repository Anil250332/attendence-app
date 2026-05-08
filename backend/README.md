# Attendance App Backend

Node.js, Express, and MySQL backend for employee management, attendance, leave approvals, payroll, admin management, JWT authentication, permission checks, and audit logging.

## Tech Stack

- Node.js + Express
- MySQL via `mysql2`
- JWT authentication
- BCrypt password hashing
- Express Validator request validation
- PDFKit payslip PDF output

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create your environment file:

   ```bash
   cp .env.example .env
   ```

3. Create the database tables:

   ```bash
   mysql -u root -p < database/schema.sql
   ```

4. Start the API:

   ```bash
   npm run dev
   ```

The API runs on `http://localhost:5000` by default.

## Default Admin

`database/schema.sql` inserts a starter Super Admin account:

- Email: `admin@example.com`
- Password hash: replace this before production use

Generate a BCrypt hash after `npm install`:

```bash
node scripts/hash-password.js "YourStrongPassword"
```

Then update the seeded `password_hash` value in MySQL.

## API Summary

Authentication:

- `POST /api/auth/login`

Admins:

- `GET /api/admins` Super Admin only
- `POST /api/admins`

Employees:

- `GET /api/employees?department=&status=&search=`
- `POST /api/employees`
- `PUT /api/employees/:id`
- `DELETE /api/employees/:id` soft-deactivates the employee

Attendance:

- `GET /api/attendance?date=YYYY-MM-DD`
- `POST /api/attendance/manual`
- `PATCH /api/attendance/:id`
- `GET /api/attendance/stats?days=7`

Leaves:

- `GET /api/leaves?adminStatus=Pending`
- `POST /api/leaves`
- `PATCH /api/leaves/:id/status`
- `GET /api/leaves/summary?month=5&year=2026`

Salary:

- `POST /api/salary/calculate`
- `GET /api/salary/payslip?employeeId=1&month=5&year=2026`
- `GET /api/salary/payslip?employeeId=1&month=5&year=2026&format=pdf`
- `PATCH /api/salary/update-status`

## Permissions

JWT tokens contain `role` and `permissions`. Super Admin can access everything. Managers need the matching module permission:

- `employees`
- `attendance`
- `leaves`
- `salary`
- `admins`

## Important Business Rules Implemented

- Employee `empId` and `email` are unique.
- Employee delete is a soft delete by setting `status = Inactive`.
- Manual attendance is upserted by `employeeId + date`.
- Check-in after `OFFICE_START_TIME` automatically becomes `Late` when status is `Present` or `WFH`.
- Approved leave writes `Leave` records into attendance for each covered date.
- Attendance entries conflict with approved leave unless the attendance status is `Leave`.
- Leave rejection requires `rejectionReason`.
- Salary calculation uses attendance totals for the selected month.
- Manual attendance and salary changes are written to `audit_logs`.

## Request Examples

Login:

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"YourStrongPassword"}'
```

Create employee:

```bash
curl -X POST http://localhost:5000/api/employees \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "empId": "EMP001",
    "name": "Asha Kumar",
    "email": "asha@example.com",
    "password": "Password@123",
    "department": "Engineering",
    "role": "Developer",
    "joiningDate": "2026-05-03",
    "baseSalary": 60000
  }'
```

Manual attendance:

```bash
curl -X POST http://localhost:5000/api/attendance/manual \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "employeeId": 1,
    "date": "2026-05-03",
    "checkIn": "09:45",
    "checkOut": "18:00",
    "status": "Present",
    "manualEntryReason": "Biometric device was offline"
  }'
```
