# Attendance App Bug Audit

Date: 2026-05-09  
Scope checked: `my-app` mobile app, `backend` API, `Admin Panel`

## Summary

App mein instability ka main pattern duplicate state/routing logic, hard-coded network config, mixed API clients, aur incomplete verification tooling se aa raha hai. Manager tabs ka employee tabs mein badalna directly reproducible code issue hai. Check-in "Network Error" ke multiple likely causes hain: fixed LAN IP, multipart upload handling, 30s timeout, and missing retry/health checks.

## P0 / High Priority Bugs

### 1. Manager check-in ke baad employee bottom tabs aa sakte hain

- Evidence: `my-app/app/attendance-success.tsx:16-17` success ke 2.5s baad hamesha `pathname: '/(tabs)'` par redirect karta hai.
- Impact: Manager/Super Admin ka app employee tab layout mein chala jata hai. Isliye manager ke special pages/buttons disappear ho jaate hain.
- Root cause: Attendance flow role-aware nahi hai. Success screen auth state se role check nahi karti.
- Fix: Success redirect ke liye shared helper use karo: manager/super admin/employee permissions ke basis par `/(manager-tabs)` ya `/(tabs)` choose karo.

### 2. Attendance modal close fallback bhi manager ko employee tabs mein bhejta hai

- Evidence: `my-app/app/mark-attendance.tsx:52` fallback `router.replace('/(tabs)')`.
- Impact: Agar modal direct open hua ya navigation stack missing hua, manager employee layout mein land karega.
- Root cause: Same role-aware route helper missing.
- Fix: `router.canGoBack()` false case mein role-based home route use karo.

### 3. Role detection app mein inconsistent hai

- Evidence:
  - `my-app/app/index.tsx:15-18` manager check mein `permissions?.includes('employees')` bhi allowed hai.
  - `my-app/app/login.tsx:45-46` only exact `Super Admin` / `Manager` strings check karta hai.
  - `my-app/app/(manager-tabs)/_layout.tsx:14-16` only lowercase role check karta hai, permissions ignore karta hai.
- Impact: Same user kabhi manager route mein ja sakta hai, kabhi employee route mein redirect ho sakta hai. Stored profile ya casing change hone par intermittent glitches possible hain.
- Root cause: Centralized `isManagerUser()` function nahi hai.
- Fix: Ek shared helper banao, e.g. `utils/roles.ts`, aur login/index/layout/success sab jagah wahi use karo.

### 4. Mobile backend URL hard-coded local IP par locked hai

- Evidence: `my-app/constants/api.ts:1` = `http://192.168.1.8:5000/api`.
- Impact: Phone Wi-Fi/IP change, backend port change, emulator vs real device difference, ya PC IP change hone par intermittent `Network Error`.
- Root cause: Runtime environment config nahi hai. Mobile app fixed LAN IP assume karta hai.
- Fix: `.env`/Expo config se API URL inject karo. Dev ke liye visible diagnostics add karo: current API URL, health check, and "server unreachable" reason.

### 5. Admin panel and backend default port mismatch

- Evidence:
  - Admin panel default: `Admin Panel/src/config/env.js:4` uses `http://localhost:5001`.
  - Backend env fallback: `backend/src/config/env.js:6` fallback `5001`.
  - Actual backend `.env` has `PORT=5000`.
- Impact: Admin panel may work only when `.env` is set correctly. New machine/start without env = broken API calls.
- Root cause: Defaults not aligned with actual backend `.env`.
- Fix: Standardize one backend port across backend, admin panel, mobile docs/config.

### 6. Check-in upload path has fragile multipart handling

- Evidence:
  - `my-app/services/apiService.ts:46-53` manually sets `Content-Type: multipart/form-data` and `transformRequest`.
  - `my-app/services/me.ts:13-15` has a second `markAttendance` implementation without same config.
  - Backend expects `upload.single('photo')`: `backend/src/routes/me.routes.js:38`.
- Impact: React Native multipart boundary/header issues can produce server-side missing file/body or client-side `Network Error`.
- Root cause: Two API clients and manual multipart header setup.
- Fix: Keep one attendance API function. In React Native, usually let Axios set multipart boundary from `FormData`; avoid forcing `Content-Type` unless tested on device.

### 7. Backend smoke tests are failing

- Command: `npm test` in `backend`
- Result: 1 pass, 7 fail.
- Main failure: `admin login returns a JWT token` expects `response.body.token`, but backend returns `{ success, message, data: { token, user } }`.
- Impact: Tests do not validate real backend contract. Protected endpoint tests then fail with `401` because token was never captured.
- Root cause: Tests are stale relative to auth response shape.
- Fix: Update tests to read `response.body.data.token`, then re-run all backend tests.

## P1 / Functional Bugs And Glitches

### 8. Global socket hook is imported but not mounted at root

- Evidence: `my-app/app/_layout.tsx` imports `useSocket`, but lint reports it unused.
- Impact: Real-time refresh may only work on screens that explicitly call `useSocket`. Other screens can show stale role/attendance/notification data.
- Root cause: Socket connection is screen-scoped instead of app-scoped.
- Fix: Add an authenticated `SocketProvider`/component inside Redux provider, or remove screen-level duplicate usage.

### 9. Auth interceptor clears storage but does not update Redux or redirect immediately

- Evidence: `my-app/services/api.ts` and `my-app/services/apiService.ts` remove `userToken`/`userData` on 401.
- Impact: UI can still believe user is logged in until next reload/navigation. This can look like random glitches.
- Root cause: Interceptor only mutates storage, not Redux state/navigation.
- Fix: Dispatch logout/clear auth from a single API layer, or emit an auth-expired event handled by root navigation.

### 10. Duplicate API clients can drift

- Evidence:
  - `my-app/services/api.ts`
  - `my-app/services/apiService.ts`
  - `my-app/services/me.ts`
- Impact: Same endpoint called with different headers/error handling. Bugs become screen-specific and intermittent.
- Root cause: API layer split over time.
- Fix: Keep one Axios instance and one service layer. Delete/merge duplicates after route usage audit.

### 11. Check-in can be blocked by backend office closing rule

- Evidence: `backend/src/services/attendance.service.js:117` rejects check-in after office close.
- Impact: User may see submission failure around/after shift end. If frontend maps it poorly, user may think it is network error.
- Root cause: Strict backend business rule plus generic client error messages.
- Fix: Surface exact backend message in UI. Add pre-check endpoint or office timing display before opening camera.

### 12. No retry/queue for attendance submission

- Evidence: `camera-check-in.tsx` submits once and shows error.
- Impact: Temporary Wi-Fi drop loses the attempt. User must retake photo.
- Root cause: No upload retry/offline queue.
- Fix: Add retry button using same captured compressed image for short-term retries. Later, add offline queue if required.

### 13. Location fetch can delay/fail check-in

- Evidence: `camera-check-in.tsx` requires `Location.getCurrentPositionAsync`; if unavailable, it blocks submit.
- Impact: GPS delay looks like app hang or failed check-in.
- Root cause: Location and photo capture are coupled; no timeout-specific UI.
- Fix: Add explicit location loading/error state and timeout. Consider allowing submit with "location unavailable" only if business permits.

### 14. Manager dashboard uses local component state, employee dashboard uses Redux

- Evidence: `my-app/app/(manager-tabs)/index.tsx` fetches `getAttendance()` into local state; employee home uses Redux attendance slice.
- Impact: After check-in, manager dashboard may not refresh consistently compared to employee dashboard.
- Root cause: Two dashboards implement same attendance status logic separately.
- Fix: Reuse attendance slice/selectors for both employee and manager home.

### 15. Success screen does not refresh attendance before redirect

- Evidence: `attendance-success.tsx` only waits and redirects.
- Impact: Home can briefly show stale "Mark Attendance" button after success until next fetch/socket refresh.
- Root cause: Success flow trusts previous Redux update/socket instead of forcing refresh.
- Fix: Dispatch `fetchAttendance(30)` before or after redirect, or update route target with state and refresh.

## P2 / Code Quality Issues Causing Instability

### 16. Mobile lint fails

- Command: `npm run lint` in `my-app`
- Result: 14 errors, 79 warnings.
- Examples:
  - `react/no-unescaped-entities` in multiple screens.
  - Missing hook dependencies in login/index/layout/screens.
  - Many unused imports/variables.
- Impact: Hook dependency warnings are especially relevant to stale UI and intermittent behavior.
- Fix: Fix lint errors first, then warnings touching hooks/navigation/data fetching.

### 17. Admin panel lint fails heavily

- Command: `npm run lint` in `Admin Panel`
- Result: 48 errors, 5 warnings.
- Examples:
  - Unused imports/variables.
  - `react-hooks/set-state-in-effect`.
  - Components created during render in charts/settings.
- Impact: Admin UI may have unnecessary rerenders, state resets, and maintainability issues.
- Fix: Clean unused code, move nested components outside render, review effect-derived state.

### 18. Backend test contract mismatch hides real regressions

- Evidence: Tests still expect old auth shape.
- Impact: CI/test suite cannot tell whether auth/admin/attendance APIs are actually working.
- Fix: Update smoke tests and add mobile-specific `/me/attendance` multipart test.

### 19. User-facing text has mojibake/encoding artifacts

- Evidence: Several mobile screens show characters like `â€¢` and `ðŸš€`.
- Impact: UI looks broken/unpolished.
- Root cause: File encoding or copy-paste corrupted Unicode.
- Fix: Replace corrupted text with ASCII or proper UTF-8 characters. Keep project encoding consistent.

### 20. Upload file size and timeout may be close to device reality

- Evidence:
  - Mobile API timeout: `my-app/constants/api.ts:2` = 30000 ms.
  - Backend upload limit: `backend/src/middleware/upload.middleware.js:38` = 5 MB.
  - Client compresses image, but device/network variance remains.
- Impact: Slow LAN or camera image pipeline can fail as network/timeout issue.
- Fix: Log upload duration and response status. Consider lower image size/quality or a longer timeout only for attendance upload.

## Recommended Fix Order

1. Fix manager route bug: `attendance-success.tsx`, `mark-attendance.tsx`, and shared role helper.
2. Standardize API URL/port config for mobile/admin/backend.
3. Merge mobile API clients and fix multipart attendance submission.
4. Update backend tests to current auth response shape.
5. Fix mobile lint errors and hook dependency warnings.
6. Add attendance upload retry and better error messages.
7. Clean admin panel lint errors.

## Verification Run

- `my-app`: `npm run lint` failed with 14 errors and 79 warnings.
- `backend`: `npm test` failed with 7 failing tests due to stale auth test contract.
- `Admin Panel`: `npm run lint` failed with 48 errors and 5 warnings.

