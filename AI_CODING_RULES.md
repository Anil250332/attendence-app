# AI Coding Rules For Attendance App

Review date: 2026-05-08

Purpose: is file ka goal AI ya developer ko clear rules dena hai taaki future changes proper structure me ho, existing completed work preserve rahe, aur random code changes na hon.

## 1. Source Code Change Policy

- Code me change tabhi karo jab task explicitly implementation/fix maange.
- Review/documentation task me source code, config, package files, database schema, generated assets, uploads, aur lock files ko change nahi karna.
- Existing completed features ko remove, rewrite, ya reset nahi karna.
- Kisi bhi user ke existing changes ko revert nahi karna jab tak user clearly na bole.
- Bade refactor se pehle current behavior, impacted files, aur test impact document karo.

## 2. Project Structure Rules

Current project ke three main parts hain:

- `backend`: Express + MySQL REST API, auth, attendance, leave, salary, audit, settings, notifications, socket service.
- `my-app`: Expo React Native employee/manager mobile app.
- `Admin Panel`: Vite React admin web panel.

Future code isi boundary ke andar rakho:

- Backend route files only request validation and routing handle karein.
- Backend controller files only request/response mapping karein.
- Backend service files business logic handle karein.
- Backend repository files database query abstraction ke liye use karein jahan pattern already available hai.
- Mobile app API calls `services` me centralize rakho.
- Mobile state changes Redux slices me rakho.
- Admin panel API calls `src/api/axios.js` ke through rakho.
- Shared config values env/config files se read karo, hard-coded values avoid karo.

## 3. Backend Rules

- Har protected API route me `authenticate` middleware required ho.
- Permission-based routes me `requirePermission(...)` ya `requireSuperAdmin` use karo.
- SQL queries named placeholders ke saath likho; string interpolation avoid karo except controlled fixed fragments.
- Database schema aur service code sync me rakho. Agar service me new status/column use hota hai to schema/migration bhi update hona chahiye.
- Transaction use karo jab ek operation multiple writes karta hai.
- Audit log write karo for admin changes, attendance edits, salary actions, leave approvals/rejections, login/logout.
- Production me weak default secrets allow nahi hone chahiye.
- Console debugging logs ko production code me permanent pattern mat banao; structured logger use karna better hai.
- Upload endpoints me file type, size, path, aur public URL behavior clearly define hona chahiye.
- Date/time logic me one timezone standard rakho. Current project India timezone use kar raha hai, isko consistent rakho.

## 4. Frontend Rules

- API response shape backend ke saath match honi chahiye: `success`, `message`, `data`, and pagination fields.
- Mobile app me duplicated employee/manager screens ko shared components/hooks me gradually consolidate karo, but only after tests or manual verification.
- Form validation frontend aur backend dono jagah consistent honi chahiye.
- Role-based UI backend permissions se driven hona chahiye; frontend-only restriction security nahi hoti.
- Text, labels, and status values same source/constants se use karne ka target rakho.
- Direct hard-coded API URL sirf local development ke liye allowed ho; production/staging env driven hona chahiye.
- Lint errors ko new code me introduce nahi karna.

## 5. Database And Migration Rules

- `database/schema.sql` canonical base schema hai. Service code me jo columns/status values use ho rahe hain woh schema me present hone chahiye.
- Existing production DB ke liye destructive schema changes avoid karo.
- New schema change ke liye migration note ya migration script add karo.
- ENUM values add karte time backend validation, frontend filters, salary/report logic, and tests update karo.
- Seed data me real production credentials/passwords mat rakho.

## 6. Testing Rules

- Backend changes ke baad `npm test` backend me run karo.
- Mobile changes ke baad `npm run lint` my-app me run karo.
- Admin panel changes ke baad `npm run lint` Admin Panel me run karo.
- Auth, attendance check-in/check-out, leave approval, salary calculation, and permissions high-risk areas hain. In areas me test/update mandatory hai.
- Agar test environment DB/token setup ke wajah se fail ho, result document karo instead of hiding failure.

## 7. Documentation Rules

- Completed work ka record `PROJECT_PROGRESS.md` me maintain karo.
- Known bugs/issues ka record `CODE_REVIEW_ISSUES.md` me maintain karo.
- New AI/developer instructions is file me update karo.
- Documentation me date, affected module, severity, and verification status include karo.

## 8. AI Workflow Rules

- Pehle codebase read karo, phir edit karo.
- Source files edit karne se pehle user ko short update do.
- Generated docs concise but structured rakho.
- AI ko sirf requested scope me kaam karna hai.
- Agar task review ka hai, findings first likho; implementation mat karo.
- Agar task says "code change nahi karna", to only documentation/test commands allowed hain.

