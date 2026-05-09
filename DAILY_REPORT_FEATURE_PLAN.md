# Daily Report Feature Implementation Plan

Created date: 2026-05-08

Goal: employee daily report feature add karna jisme employee apni daily work report submit kare, manager apne under employees ki reports review/seen kare, aur admin website se all reports read-only view kar sake. Implementation current project structure ke according incremental way me karni hai.

## 1. Feature Summary

Daily report flow:

- Employee app me `Reports` feature add hoga.
- Employee `Submit Today Report` button click karega.
- Form page open hoga.
- Employee name and today date auto-filled rahenge.
- Employee assigned task, completed work, pending work fill karega.
- Submit ke baad report manager panel me visible hogi.
- Manager app me employee page/manager reports section me reports button/page hoga.
- Manager apne under wale employees ki reports dekh payega.
- Latest submitted/updated report top par dikhegi.
- Manager report view karega to report ka status `Seen` ho jayega.
- Employee apne reports page me dekh payega ki report manager ne reviewed/seen ki ya nahi.
- Employee daily report sirf same day 8:00 PM tak submit/update kar sakta hai.
- 8:00 PM ke baad submit button disabled hoga.
- Manager specific employee ki today report submission ko enable/extend kar sakta hai.
- Holiday ke din employee report button disabled hoga.
- Admin panel me `Reports` page add/update hoga jahan admin all employee reports read-only dekh sakta hai.
- Admin report edit/update/delete nahi karega.

## 2. Current Structure To Follow

Backend:

- Routes: `backend/src/routes`
- Controllers: `backend/src/controllers`
- Services: `backend/src/services`
- Repositories where useful: `backend/src/repositories`
- Middleware: `backend/src/middleware`
- Schema: `backend/database/schema.sql`

Mobile app:

- Employee tabs: `my-app/app/(tabs)`
- Manager tabs: `my-app/app/(manager-tabs)`
- Shared API: `my-app/services/apiService.ts`
- Redux slices: `my-app/store/slices`
- Store: `my-app/store/index.ts`

Admin panel:

- Pages: `Admin Panel/src/pages`
- Components: `Admin Panel/src/components`
- Redux slices: `Admin Panel/src/redux/slices`
- API client: `Admin Panel/src/api/axios.js`
- Layout/sidebar: `Admin Panel/src/components/layout`

## 3. Recommended Database Design

Add new tables through migration/schema update.

### 3.1 `daily_reports`

Purpose: employee daily report records.

Suggested columns:

- `id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY`
- `employee_id BIGINT UNSIGNED NOT NULL`
- `manager_id BIGINT UNSIGNED NULL`
- `report_date DATE NOT NULL`
- `assigned_task TEXT NOT NULL`
- `completed_work TEXT NOT NULL`
- `pending_work TEXT NOT NULL`
- `status ENUM('Submitted', 'Seen') NOT NULL DEFAULT 'Submitted'`
- `seen_at TIMESTAMP NULL`
- `seen_by_manager_id BIGINT UNSIGNED NULL`
- `submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP`
- `updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`
- `is_late_enabled BOOLEAN NOT NULL DEFAULT FALSE`
- `late_enabled_by_manager_id BIGINT UNSIGNED NULL`
- `late_enabled_until DATETIME NULL`
- Unique key: `(employee_id, report_date)`
- Indexes: `(manager_id, report_date)`, `(report_date)`, `(status)`

Rules:

- One employee can have only one report per date.
- Employee can update same-day report until allowed time.
- Manager view changes `status` from `Submitted` to `Seen`.

### 3.2 `daily_report_overrides`

Purpose: manager can enable report submission after cutoff for specific employee and date.

Suggested columns:

- `id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY`
- `employee_id BIGINT UNSIGNED NOT NULL`
- `manager_id BIGINT UNSIGNED NOT NULL`
- `report_date DATE NOT NULL`
- `enabled_until DATETIME NOT NULL`
- `reason TEXT NULL`
- `created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP`
- Unique key: `(employee_id, report_date)`

Alternative: keep override columns only in `daily_reports`. But separate table is cleaner because override may exist before employee submits report.

## 4. Backend API Plan

Create:

- `backend/src/routes/daily-report.routes.js`
- `backend/src/controllers/daily-report.controller.js`
- `backend/src/services/daily-report.service.js`
- Optional: `backend/src/repositories/daily-report.repository.js`

Register route in `backend/src/app.js`:

- `/api/daily-reports`

### 4.1 Employee APIs

`GET /api/daily-reports/me`

- Purpose: employee apni report history dekhe.
- Auth: employee/admin token accepted, but employee view for self.
- Query params:
  - `page`
  - `limit`
  - `from`
  - `to`
- Response:
  - reports list
  - pagination

`GET /api/daily-reports/me/today`

- Purpose: today report status and button state.
- Response fields:
  - `canSubmit`
  - `disabledReason`
  - `cutoffTime`
  - `isHoliday`
  - `hasReport`
  - `report`
  - `override`

`POST /api/daily-reports/me/today`

- Purpose: create/update today report.
- Body:
  - `assignedTask`
  - `completedWork`
  - `pendingWork`
- Rules:
  - date backend India timezone se decide kare.
  - employee name/date frontend se trust nahi karna; backend token and server date use kare.
  - 8 PM ke baad reject unless manager override active ho.
  - holiday/off-day par reject unless future requirement explicitly allow kare.
  - same day existing report ho to update allowed before cutoff/override.

### 4.2 Manager APIs

`GET /api/daily-reports/manager`

- Purpose: manager apne under employees ki reports list dekhe.
- Auth: Manager role/permission required.
- Query params:
  - `date`
  - `employeeId`
  - `status`
  - `page`
  - `limit`
  - `search`
- Sorting:
  - latest `updated_at` first.
  - unseen/submitted reports optionally top priority.

`GET /api/daily-reports/manager/:id`

- Purpose: report details view.
- Rule:
  - report employee must be under current manager.
  - first view par status `Seen`, `seen_at`, `seen_by_manager_id` update.

`POST /api/daily-reports/manager/enable`

- Purpose: manager specific employee ke liye today report submission enable kare.
- Body:
  - `employeeId`
  - `reportDate`
  - `enabledUntil`
  - `reason`
- Rules:
  - employee must be under current manager.
  - normally only today date allow karo.
  - `enabledUntil` same date ke reasonable time tak limit karo, e.g. 11:59 PM.
  - audit log write karo.

### 4.3 Admin APIs

`GET /api/daily-reports/admin`

- Purpose: admin all employee reports read-only list dekhe.
- Auth: admin permission required, e.g. `reports`.
- Query params:
  - `date`
  - `employeeId`
  - `managerId`
  - `department`
  - `status`
  - `page`
  - `limit`
  - `search`

`GET /api/daily-reports/admin/:id`

- Purpose: admin detailed report read-only view.
- Rule:
  - admin view should not mark report as `Seen`.
  - no edit/update/delete endpoints for admin.

## 5. Business Rules

### 5.1 Cutoff Time

- Default cutoff: `20:00` India time.
- Store as setting if possible:
  - key: `daily_report_settings`
  - value: `{ "cutoff": "20:00", "timezone": "Asia/Kolkata" }`
- Backend must enforce cutoff. Frontend disabled button is only UX.

### 5.2 Holiday Rule

Report button disabled if today is holiday/off-day.

Implementation options:

- Short-term: use attendance status `Holiday` if record exists for employee/date.
- Better: create/use settings for working days and holidays.
- Current code already has `office_timings.workingDays` concept in salary service. Use same setting source if available.

Recommended rule:

- If today is not in configured working days, disable report button.
- If attendance/status holiday table is added later, check official holiday too.
- Return `disabledReason: "Today is holiday/off-day."`

### 5.3 Manager Override Rule

- Manager can enable only employees under them.
- Override allows submit/update after cutoff for that date until `enabled_until`.
- Override does not change holiday rule unless business decides otherwise.
- Every override should be audited.

### 5.4 Seen Status Rule

- Initial employee submit/update status: `Submitted`.
- Manager detail view changes status to `Seen`.
- If employee updates report after manager already saw it, status should reset to `Submitted` so manager knows there is a new update.
- Employee report list should show `Submitted` or `Seen`.

## 6. Backend Validation And Security

- Use `express-validator` in route files.
- Do not trust employee name/date from frontend for saving.
- Use `req.user.id` for employee identity.
- Manager list/detail must verify employee-manager relationship.
- Admin route must be read-only.
- Add audit logs for:
  - employee report create
  - employee report update
  - manager seen
  - manager override enable
- Avoid logging report body content in production logs.

## 7. Mobile Employee UI Plan

Add employee tab/menu item:

- `Reports`

Suggested files:

- `my-app/app/(tabs)/reports.tsx`
- `my-app/app/submit-report.tsx`
- Redux slice: `my-app/store/slices/dailyReportSlice.ts`
- API methods in `my-app/services/apiService.ts`

Employee reports screen:

- Header: Reports
- Main button: `Submit Today Report`
- Button states:
  - enabled before 8 PM on working day.
  - disabled after 8 PM with message.
  - disabled on holiday/off-day with message.
  - enabled if manager override active.
- Show today report card:
  - date
  - status `Submitted` / `Seen`
  - last updated time
- Show history list:
  - date
  - assigned task summary
  - status badge
  - viewed/seen state

Submit report screen:

- Auto-filled readonly:
  - employee name
  - today date
- Inputs:
  - assigned task
  - completed work
  - pending work
- Submit button:
  - create or update today report.
- On success:
  - navigate back to reports list or success state.

## 8. Mobile Manager UI Plan

Add manager tab/menu item:

- `Reports`

Suggested files:

- `my-app/app/(manager-tabs)/reports.tsx`
- `my-app/app/(manager-tabs)/report-details.tsx`
- Optional employee-specific reports page from employee details.

Manager reports list:

- Date filter default today.
- Search employee.
- Status filter: All / Submitted / Seen.
- Latest updated reports top.
- Report card fields:
  - employee name
  - department/role
  - date
  - status badge
  - updated time
  - assigned task preview
- Tap card opens details.

Manager report details:

- Employee info.
- Report date.
- Assigned task.
- Completed work.
- Pending work.
- Submitted/updated time.
- Seen status.
- On open, backend marks as seen.

Manager enable report:

- On today list, show employees under manager.
- For employee missing report or cutoff passed, manager can tap `Enable Today Report`.
- Optional reason input.
- Default enable until 11:59 PM today or configurable.

## 9. Admin Panel UI Plan

Use existing admin website structure.

Add/update page:

- `Admin Panel/src/pages/Reports.jsx` can be extended or create `DailyReports.jsx` if current Reports page is analytics-oriented.

Sidebar:

- Add `Daily Reports` or under existing `Reports`.

Admin list view:

- Read-only table.
- Filters:
  - date range
  - employee
  - manager
  - department
  - status
- Columns:
  - date
  - employee
  - manager
  - assigned task preview
  - completed preview
  - pending preview
  - status
  - submitted/updated time
- View details modal/page:
  - full report fields
  - seen info
  - no edit/update/delete actions.

## 10. Redux/API State Plan

Mobile daily report slice state:

- `todayStatus`
- `myReports`
- `managerReports`
- `selectedReport`
- `loading`
- `error`
- `pagination`

Admin panel daily report slice state:

- `reports`
- `selectedReport`
- `filters`
- `loading`
- `error`
- `pagination`

API response shape should follow existing pattern:

- `success`
- `message`
- `data`
- `pagination` where list API uses pagination.

## 11. Implementation Phases

### Phase 1: Backend Foundation

- Add database tables/migration.
- Add daily report routes/controller/service.
- Add employee APIs.
- Add manager APIs.
- Add admin read-only APIs.
- Add audit logs.
- Add app route registration.

### Phase 2: Employee Mobile

- Add employee reports tab.
- Add today status API integration.
- Add submit report form.
- Add report history list.
- Add status badges and disabled messages.

### Phase 3: Manager Mobile

- Add manager reports tab/list.
- Add report detail screen.
- Add manager seen flow.
- Add enable-today-report flow.
- Add employee detail page report button if needed.

### Phase 4: Admin Panel

- Add daily reports page or extend current reports page.
- Add read-only table and details modal.
- Add filters and pagination.
- Add sidebar navigation.

### Phase 5: Testing And Verification

- Backend tests:
  - employee can submit before 8 PM.
  - employee cannot submit after 8 PM.
  - manager override allows submit after 8 PM.
  - holiday/off-day disables submit.
  - manager can only see own employees.
  - manager view marks report as seen.
  - employee update after seen resets to submitted.
  - admin can view all but cannot edit/delete.
- Mobile manual tests:
  - employee submit flow.
  - disabled states.
  - report history status.
  - manager list/detail/enable.
- Admin manual tests:
  - filters.
  - detail view.
  - no edit/delete actions.

## 12. Edge Cases To Handle

- Employee has no manager.
- Manager relationship changes after report submission.
- Employee submits at exactly 8:00 PM.
- Server timezone differs from device timezone.
- Employee opens form before 8 PM but submits after 8 PM.
- Manager opens same report multiple times.
- Employee updates report after manager has seen it.
- Holiday/off-day with manager override.
- Duplicate submit requests due to slow network.
- Offline/mobile network failure.

## 13. Recommended UX Text

Employee disabled messages:

- After cutoff: `Daily report submission is closed for today. Please contact your manager.`
- Holiday/off-day: `Daily report is not required today.`
- Already submitted and editable: `You can update today's report until 8:00 PM.`
- Seen: `Your manager has reviewed this report.`
- Submitted: `Submitted, waiting for manager review.`

Manager messages:

- Seen: `Report marked as seen.`
- Enable: `Employee can submit today's report until the selected time.`

## 14. Final Recommendation

Best implementation approach is backend-first. Pehle database, APIs, and rules strong banayein because 8 PM cutoff, holiday disable, manager permission, and seen status security-sensitive rules hain. Frontend button disable sirf user experience ke liye hona chahiye; actual validation backend service me enforce honi chahiye.

