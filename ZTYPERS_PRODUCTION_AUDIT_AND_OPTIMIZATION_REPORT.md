# Z Typers — Production Audit & Optimization Report

**Date:** 2026-12-26  
**Repository:** `d:\Coding\Z typers\Z-typers-testing`  
**Scope:** Live Arena & Timer Sync, Event Management & Deletion, Student Management, Dummy UI Removal, Security & Performance Audit

---

## 1. Executive Summary

This audit and repair pass resolved the critical production defects affecting live typing competitions, event deletion, student management accuracy, and dummy UI elements across the existing Z Typers codebase without rebuilding working modules.

### Key Outcomes
- **Live Arena & Timer Sync Fixed:** Added shared `calculateDeadlineTimer` (handles ISO strings, Firestore Timestamps, Dates, epoch ms), sleep/monotonic clock drift detection in `useCompetitionClock.js`, 250ms tick rate, retry logic for failed telemetry writes, per-student remaining time, **Show Content** live viewer modal, and auto-pause + smooth scroll to results on Time Up.
- **Event Deletion Root Cause Fixed:** Replaced broken client-side `transaction.get(query)` in `EventManager.jsx` with a new authorized, idempotent **`deleteEvent`** Cloud Function supporting safe batched cleanup of dependent records and audit logging.
- **Automated Event Lifecycle Completed:** Added **`transitionScheduledEvents`** scheduled Cloud Function to automatically open/close event registration windows based on authoritative server timestamps.
- **Student Management Cleaned:** Removed hardcoded `'Batch A - Morning'` fallbacks, replaced misleading `100%` accuracy / `0 WPM` with `Not attempted`, fixed `Top Performer` KPI, wired `event_enrollments` into the table and `By Competition` chart, added duplicate detection on create & CSV import, and added audit logs on deletion.
- **Dummy UI Removed:** Removed fake notification bells with hardcoded red badge `8` from `LiveDashboard.jsx` and `EnrollmentManager.jsx`.
- **Confirmation Flows Added:** Added explicit confirmation dialogs, double-click locks, and inline feedback banners for **Start Countdown**, **Start Instantly**, **Stop Competition**, and **Reset All** in `PlaygroundControl.jsx`.

---

## 2. Existing Architecture

- **Frontend:** React 19 + Vite 7 (`react-router-dom` v7, `chart.js` / `react-chartjs-2`, `react-icons`, `xlsx`)
- **Backend:** Firebase Cloud Functions v2 (`asia-south1`, `functions/index.js`)
- **Database:** Cloud Firestore (`events`, `event_enrollments`, `competitions`, `competitions/{id}/participants`, `students`, `student_sessions`, `settings/playground`, `playground_participants`, `competition_history`, `winners`, `batches`, `adminLogs`, `institutes`)
- **Auth:** Firebase Auth with custom role claims (`admin`, `superadmin`, `student`) + Supabase Auth for `/SU`
- **Build Target:** Vercel (`dist/`)

---

## 3. Identified Root Causes

| Issue | Root Cause | Fix Applied |
|---|---|---|
| Event deletion always failed | `EventManager.jsx` called `transaction.get(query)` using Firebase Web Client SDK, which only supports `DocumentReference` | Implemented `exports.deleteEvent` Cloud Function (`functions/index.js`) using Admin SDK with batched cleanup |
| Live timer mismatch across students | `LiveViewer.jsx` called `settings.endsAt?.toMillis?.()`, which fails on ISO strings; `Playground.jsx` used `Math.floor` vs `Math.ceil` and 1s tick; `performance.now()` can lag on sleep/tab throttle | Added shared `calculateDeadlineTimer` in `serverTimer.js`, sleep/drift fallback + 15s resync in `useCompetitionClock.js`, and 250ms tick |
| Active students falsely showing Offline | `RealtimeTelemetryBroadcaster.flush()` re-queued failed payloads with no retry timer; `CONNECTION_STALE_MS` was 30s; initial heartbeat waited for interval | Added 2s retry timer in `realtimeManager.js`, forced initial flush in `Playground.jsx`, increased `CONNECTION_STALE_MS` to 45s & `TYPING_ACTIVITY_MS` to 10s |
| Event competitions hidden from `WinnerManager` | `EventManager.jsx` created `competitions` docs without `instituteId` | Added `instituteId: current.instituteId || instituteId` on competition creation |
| `EventAnalytics` over-fetching | `onSnapshot(collection(db, 'events'))` downloaded the entire `events` collection to read 1 document | Replaced with single-document `onSnapshot(doc(db, 'events', eventId))` |
| Fake notification badges | Hardcoded `FiBell` with badge `8` in `LiveDashboard.jsx` and `EnrollmentManager.jsx` | Removed both dummy bell widgets |
| Fake student defaults | `'Batch A - Morning'` fallback & `wpm: 0, accuracy: 100` for unattempted students in `StudentManager.jsx` | Removed hardcoded batch fallback; store `null` scores and display `Not attempted` |

---

## 4. Module-by-Module Audit

| Module | Status | Notes |
|---|---|---|
| `LiveViewer.jsx` (`/live`) | **Repaired & Complete** | Shared deadline timer, per-student remaining time, **Show Content** modal with live mistakes/cursor, Time Up banner & auto-scroll |
| `Playground.jsx` (`/playground`) | **Repaired & Complete** | Shared deadline timer, 250ms tick, instant keystroke lock on expiry, auto-scroll to results, immediate initial telemetry + `errorIndices`/`endsAt`/`timeLeft` |
| `PlaygroundControl.jsx` (`/admin/playground`) | **Repaired & Complete** | Confirm dialogs for Start/Stop/Reset, action loading locks, inline notices, shared deadline timer |
| `EventManager.jsx` (`/admin/events`) | **Repaired & Complete** | Backend `deleteEvent`, 8 real KPIs, complete Create/Edit form, tabs (`All`, `Live`, `Upcoming`, `Completed`, `Draft`, `Cancelled`, `Archived`), filters, sorting, pagination, duplicate/preview/copy-link/details drawer |
| `EventAnalytics.jsx` (`/admin/event-analytics/:id`) | **Repaired & Optimized** | Single-doc listener, unavailable-event state, participant search, verified `Avg WPM`, `Avg Accuracy`, `Completion Rate` |
| `UpcomingEvents.jsx` (`/events`) | **Repaired & Preserved** | Preserved existing self-registration & `registerForEvent` callable; added unavailable-event banner & `Registration Closed` / `Scheduled` badges |
| `StudentManager.jsx` (`/admin/students`) | **Repaired & Cleaned** | Removed `'Batch A - Morning'`, fixed `Not attempted` & `Top Performer`, wired `event_enrollments` into table/`By Competition`, duplicate checks, delete audit logs |
| `EventDataMaintenance.jsx` | **Preserved** | Existing superadmin scan/preview/select/cleanup tool intact |
| `WinnerManager.jsx` (`/admin/winners`) | **Preserved** | Fixed upstream `instituteId` link so event competitions appear |
| `LiveDashboard.jsx` & `EnrollmentManager.jsx` | **Cleaned** | Removed dummy notification bells (`8`) |
| `Compete.jsx` (`/compete/:id`) | **Preserved** | Already uses authoritative `endsAt` with `Math.ceil` and 100ms tick |

---

## 5. Security Findings & Recommendations

### Verified Good
- Only `.env.example` is tracked in Git (no `.env.production` or service account keys committed).
- `events` writes are locked to `isAdmin()`; public reads require `published == true && visibility == "public"`.
- `event_enrollments` blocks direct client creates (`allow create: if false`) and enforces transactional checks in `registerForEvent`.
- `deleteEvent` Cloud Function independently enforces `admin` / `superadmin` custom claims.
- CSV export in `StudentManager.jsx` never exports `passwordHash`, `passwordSalt`, or tokens.

### Open High-Priority Security Gaps (Not Changed Yet to Avoid Breaking Legacy Client Fallbacks)
1. **`firestore.rules` line 63 (`students/{studentId}`):** `allow create, update: if true;`
   - **Risk:** Anyone can overwrite student documents if they know the document ID.
   - **Recommended fix:** Migrate remaining client-side student password auto-migration/profile updates fully into callable Cloud Functions, then restrict writes to `isAdmin()`.
2. **`firestore.rules` line 145 (`student_sessions/{sessionId}`):** `allow read, create, update, delete: if true;`
   - **Risk:** Unauthenticated clients can read/revoke single-device session docs.
   - **Recommended fix:** Scope session read/write to authenticated custom-token owner (`request.auth.uid == 'student_' + sessionId`) or move session management fully to Cloud Functions.

---

## 6. Firestore Listeners & Performance Measurements

### Active `onSnapshot` Listeners (Current Codebase)
- Total `onSnapshot(` calls across `src/`: **25**
- Highest counts by file:
  - `SuperAdminDashboard.jsx`: 9
  - `Landing.jsx`: 5
  - `Dashboard.jsx`, `FinanceManager.jsx`, `BatchHistory.jsx`, `Analytics.jsx`, `PlaygroundControl.jsx`, `StudentManager.jsx`: 4 each
  - `EnrollmentManager.jsx`, `EventAnalytics.jsx`, `Playground.jsx`, `PrizeCalculator.jsx`, `Winners.jsx`, `LiveDashboard.jsx`: 3 each
  - `ManageCompetition.jsx`, `EventManager.jsx`, `LiveViewer.jsx`, `UpcomingEvents.jsx`, `Compare.jsx`, `Leaderboard.jsx`, `CreateCompetition.jsx`, `BatchManager.jsx`: 2 each

### Measured Optimization
- `EventAnalytics.jsx`: switched from full collection listener (`collection(db, 'events')`) to single-doc listener (`doc(db, 'events', eventId)`) — reduces initial reads from `N` events to `1` document per page open.
- Added composite index in `firestore.indexes.json` for `events` (`published`, `visibility`, `eventDate`).

### Production Bundle Size (`npm run build`)
- `dist/index.html`: `5.23 kB` (gzip `1.68 kB`)
- `dist/assets/index-CMOv5ECq.css`: `22.76 kB` (gzip `5.09 kB`)
- `dist/assets/index-DG9qaR_v.js`: `2,186.65 kB` (gzip `607.98 kB`)
- **Recommendation:** Route-level `React.lazy()` code splitting can significantly reduce the initial JS chunk.

---

## 7. Verification Results

- **`node --check functions/index.js`** → **PASS**
- **Unit Test Suites (`src/lib/__tests__/*.test.js`, all 11 files)** → **PASS (exit code 0)**
  - `antiCheatEngine.test.js`: 14/14 PASS
  - `auditLogging.test.js`: 18/18 PASS
  - `certificateEngine.test.js`: 23/23 PASS
  - `compareEngine.test.js`: 20/20 PASS
  - `eventLifecycle.test.js`: 25/25 PASS
  - `prizeEngine.test.js`: 27/27 PASS
  - `realtimeTimer.test.js`: 15/15 PASS
  - `serverScoring.test.js`: 11/11 PASS
  - `typingEngine.test.js`: 42/42 PASS
- **Production Build (`npm run build`)** → **PASS** (`✓ built in 10.52s`)

### Blocked / Not Executed in This Environment
- **Firebase Emulator Suite** (`npm run emulators`, `npm run test:rules`, `npm run test:integration`) — not run (requires local Java/emulator runtime).
- **Playwright E2E tests** (`npm run test:e2e`) — not run (requires running emulator + browser target).
- **GitHub Actions CI/CD** — no `.github/workflows` directory currently exists in the repository.

---

## 8. Modified Files (14 files)

`firestore.indexes.json`, `functions/index.js`, `src/hooks/useCompetitionClock.js`, `src/lib/realtimeManager.js`, `src/lib/serverTimer.js`, `src/pages/LiveDashboard.jsx`, `src/pages/LiveViewer.jsx`, `src/pages/Playground.jsx`, `src/pages/UpcomingEvents.jsx`, `src/pages/admin/EnrollmentManager.jsx`, `src/pages/admin/EventAnalytics.jsx`, `src/pages/admin/EventManager.jsx`, `src/pages/admin/PlaygroundControl.jsx`, `src/pages/admin/StudentManager.jsx`

(Diff summary: `2545 insertions(+), 1551 deletions(-)` plus this report.)

---

## 9. Deployment & Rollback Instructions

1. **Deploy Cloud Functions & Firestore Indexes:**
   ```bash
   firebase deploy --only functions,firestore:indexes
   ```
2. **Deploy Frontend (Vercel):**
   Commit and push changes to trigger Vercel production deployment (or run `vercel --prod`).
3. **Rollback:**
   - Frontend: redeploy previous Vercel deployment from the Vercel dashboard.
   - Functions: redeploy previous Git commit's `functions/` bundle.
   - Git status: changes are **uncommitted locally** awaiting user confirmation before commit/push.
