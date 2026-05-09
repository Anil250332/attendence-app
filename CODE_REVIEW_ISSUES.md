# Code Review Issues And Bugs

Review date: 2026-05-08

Scope: code review only. Source code was not changed. Findings below are based on static review plus `npm test`/`npm run lint` outputs.

## Critical Issues

### 1. Database schema does not match backend salary service

- Location: `backend/src/services/salary.service.js:21-24`, `backend/src/services/salary.service.js:196-211`
- Schema location: `backend/database/schema.sql:95-111`
- Issue: salary service reads/writes `total_wfh`, `total_late`, `total_half_days`, and `total_absent`, but these columns are not present in base `salaries` table schema.
- Impact: fresh database setup can fail salary listing/calculation with unknown column errors.
- Required fix later: add migration/schema columns or remove service references after deciding final salary model.

### 2. `Holiday` attendance status is used in code but missing from schema ENUM

- Location: `backend/src/routes/attendance.routes.js:19`, `:40`, `:52`, `:79`
- Location: `backend/src/services/salary.service.js:49`, `backend/src/services/attendance.service.js:190-194`
- Schema location: `backend/database/schema.sql:48`
- Issue: backend validation and salary logic allow/read `Holiday`, but attendance table ENUM only has `Present`, `Absent`, `Late`, `WFH`, `HalfDay`, `Leave`.
- Impact: manual attendance/status updates with `Holiday` can fail at DB insert/update time.
- Required fix later: either add `Holiday` to schema/migration or remove it from validations/business logic.

### 3. Backend smoke tests currently fail after auth

- Command: `npm test` in `backend`
- Result: 1 passed, 7 failed.
- Main failure: `admin login returns a JWT token` expected `response.body.token`, but token was undefined.
- Follow-on failures: protected admin/employee/attendance/leave/salary tests returned 401.
- Impact: current backend test suite is not green, so changes cannot be safely verified through tests yet.
- Required fix later: align test expected login response shape with API response or fix login API response, then re-run full suite.

## High Issues

### 4. Production JWT secret has unsafe fallback

- Location: `backend/src/config/env.js:13`
- Issue: `JWT_SECRET` falls back to `development-only-secret`.
- Impact: if production env misses `JWT_SECRET`, tokens become guessable.
- Required fix later: fail startup in production when required secrets are missing.

### 5. CORS allows broad origins with credentials

- Location: `backend/src/app.js:26-33`
- Issue: CORS callback allows incoming origin or `*` while `credentials: true` is enabled.
- Impact: loose origin policy can create security risk and inconsistent browser behavior.
- Required fix later: use explicit allowed origin list per environment.

### 6. Uploaded attendance images are publicly served without auth

- Location: `backend/src/app.js:37`
- Issue: `/api/uploads` is served as static public files.
- Impact: attendance face/location evidence images can be accessed by URL if path is known.
- Required fix later: protect upload access or use signed/authorized file serving.

### 7. Mobile app API base URL is hard-coded

- Location: `my-app/constants/api.ts:1`
- Issue: mobile API points directly to `https://app.adryter.in/api`.
- Impact: local/staging/prod builds are hard to separate and accidental production traffic is possible.
- Required fix later: move API base URL to env/app config.

## Medium Issues

### 8. Mobile lint has 10 errors and 69 warnings

- Command: `npm run lint` in `my-app`
- Errors include:
  - `app/check-email.tsx`: unescaped apostrophes at lines 32, 42, 57.
  - `app/forgot-password.tsx`: unescaped apostrophe at line 55.
  - `app/mark-attendance.tsx`: unescaped apostrophes/quotes around lines 100, 103, 106.
  - `app/notifications.tsx`: unescaped apostrophe at line 127.
- Warnings include many unused imports/variables, broad `any` usage, and missing hook dependencies.
- Impact: app lint gate fails and may hide real regressions.

### 9. Admin panel lint has 42 errors and 2 warnings

- Command: `npm run lint` in `Admin Panel`
- Error types include:
  - unused imports/variables
  - synchronous `setState` inside effects
  - components created during render
- Affected examples:
  - `src/components/admins/AddAdminModal.jsx`
  - `src/components/attendance/EditAttendanceModal.jsx`
  - `src/components/dashboard/AttendanceChart.jsx`
  - `src/pages/Settings.jsx`
  - `src/pages/Reports.jsx`
- Impact: admin lint gate fails and React compiler/hook rules indicate maintainability/performance risks.

### 10. Debug logging is present in backend request/service paths

- Locations include:
  - `backend/src/controllers/attendance.controller.js:70-71`, `:89-90`
  - `backend/src/controllers/me.controller.js:71-72`
  - `backend/src/services/attendance.service.js:501-620`
  - `backend/src/services/socket.service.js`
- Issue: request body/file and socket details are logged directly.
- Impact: noisy logs and possible sensitive data exposure in production logs.
- Required fix later: replace with environment-aware structured logging and avoid logging files/tokens/personal data.

### 11. Type safety is weak in mobile app

- Locations: many `any` usages in `my-app/app/**`, `my-app/store/slices/**`, `my-app/services/apiService.ts`.
- Issue: API objects, Redux state, route params, and list items use broad `any`.
- Impact: frontend/backend contract mismatches can reach runtime.
- Required fix later: define shared interfaces for User, Attendance, Leave, Salary, Notification, and API responses.

## Low / Maintainability Issues

### 12. Duplicated mobile screens between employee and manager tabs

- Locations: `my-app/app/(tabs)` and `my-app/app/(manager-tabs)`
- Issue: attendance, leave, salary, profile, notifications have similar copies.
- Impact: fixes may be applied in one role flow but missed in the other.
- Required fix later: extract shared screen components/hooks while preserving role-specific behavior.

### 13. Backend service files are becoming large

- Examples:
  - `backend/src/services/attendance.service.js`
  - `backend/src/services/salary.service.js`
  - `backend/src/services/leave.service.js`
- Issue: business rules, SQL, notifications, and audit logic are mixed in long files.
- Impact: harder review and higher regression risk.
- Required fix later: split carefully by domain helper functions/repositories after tests are green.

### 14. Documentation/setup can be stronger

- Issue: root-level architecture, environment setup, migration policy, and runbook are not fully centralized.
- Impact: new AI/developer may make inconsistent changes.
- Required fix later: keep `AI_CODING_RULES.md`, `PROJECT_PROGRESS.md`, and this issue file updated.

## Recommended Fix Order

1. Fix backend test login response mismatch so smoke tests can verify protected APIs.
2. Align database schema with service logic for salary columns and `Holiday` status.
3. Lock down production env validation, JWT secret, CORS origins, and upload access.
4. Fix mobile lint errors first, then warnings in touched areas.
5. Fix admin panel lint errors by category.
6. Add/expand tests for attendance status calculation, salary calculation, leave approval, and permission rules.

