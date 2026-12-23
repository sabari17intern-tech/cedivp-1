# Reports, Money Removal, Drive & Bootcamp Cleanup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove money from the UI and exports, add evaluator / funded filters and an attempts graph to Reports, limit report downloads to evaluated students, redesign student Notifications, remove bootcamp, and let admins save generated reports to the shared Drive folder.

**Architecture:** Pure helpers in a new `src/services/reportUtils.js` (unit-tested with Vitest) drive the Reports page, the graph (inline SVG component) and the exports. Stored data shape is unchanged — amount fields stay in the database but are never shown or asked for. Drive upload goes through a user-deployed Google Apps Script web app whose URL is saved in Settings.

**Tech Stack:** React 18, Vite 6, jsPDF, xlsx, Vitest (new dev dependency).

**Spec:** `docs/superpowers/specs/2026-12-23-reports-cleanup-design.md`

## Global Constraints
- No `₹`, `fmtMoney`, "Sanctioned", "Requested", "₹3,00,000", "40% / 40% / 20%" in any rendered UI, PDF or Excel output.
- "Grant ID" and the programme name stay.
- Placeholder idea name `Student Grant Proposal` is never displayed; show the founder name only.
- Funded = stage index ≥ index of `approval` (Voucher 1), or `grant.sanctionLetterNo` set, or `grant.approvedAmount > 0`.
- Evaluated = at least one attempt in Round 1 or Round 2 with a numeric `scoreOutOf10`.
- Evaluators: `Arun Kumar R` (Round 1), `Sakthivel S` (Round 2); attempt `by` field is the source of truth.
- Drive folder id: `1uW33s_j7C4qc6xMVlOWj1HCdLxOsSglu`.
- Do not change the database schema or delete stored fields.

## Review Focus
- App with no rounds at all → not evaluated, excluded from downloads, graph shows "No attempts yet" (test in Task 1).
- Attempt with missing `by` → counted under the round's default evaluator (test in Task 1).
- Unequal attempt counts across students → graph averages only students who have that attempt (test in Task 1).
- Drive URL not set in Settings → "Save to Drive" button explains setup instead of failing silently (manual check in Task 6).
- Legacy stage `bootcamp` in saved data → still maps to Registration with no "bootcamp" text shown (manual check in Task 5).

---

### Task 1: Report helpers

**Files:** Create `src/services/reportUtils.js`, `src/services/reportUtils.test.js`; Modify `package.json` (add `vitest`, script `"test": "vitest run"`).

**Interfaces — Produces:**
- `EVALUATORS: {key:'r1'|'r2', name:string}[]`
- `isEvaluated(app) -> boolean`
- `isFunded(app) -> boolean`
- `displayIdea(app) -> string` ('' for placeholder / empty)
- `appAttempts(app) -> {round:1|2, attemptNumber:number, score:number|null, by:string, date:string}[]` (missing `by` → round default)
- `filterByEvaluator(apps, name|'all') -> app[]` (apps with ≥1 attempt by that evaluator)
- `attemptSeries(apps, evaluator='all') -> {attempts:number[], r1:(number|null)[], r2:(number|null)[]}` — average score per attempt number per round, `null` where no data.

- [ ] Tests: `isEvaluated` false for `{rounds:{}}`, true when r1 attempt score 6; `isFunded` true for stage `grant_phase1`, false for `data_collection`; `displayIdea({ideaName:'Student Grant Proposal'}) === ''`; attempt without `by` in r2 reports `Sakthivel S`; `attemptSeries` for two apps (r1 scores [4,7] and [6]) gives `attempts=[1,2]`, `r1=[5,7]`, `r2=[null,null]`.
- [ ] Run `npx vitest run` → FAIL; implement; → PASS.

### Task 2: Remove money from UI and exports
**Files:** Login, Register, AddApplicationModal, Drawer, StartupsList, WorkflowPipeline, AnalyticsView, GrantsDisbursement, SanctionGrantModal, SendNotificationModal, MyDashboard, MyDetails, MyGrant, excelService, pdfService, Sidebar.
- Remove funding-requested inputs and amount columns/cards. Sanction modal records letter no + date only ("Record Funding Approval"); phase rows show status + date only. Replace `approvedAmount > 0` checks with `isFunded`. Student "Grant Money" page renamed "Funding Status". Sample Excel template drops "Funding Requested".
- [ ] `grep -rn "fmtMoney\|₹\|Sanctioned\|Requested" src --include=*.jsx --include=*.js` shows only `utils.js` definition and stored-field names; `npm run build` passes.

### Task 3: Founder name only
**Files:** MyProfile, MyDashboard, ReportsView, pdfService, excelService, AuthContext (new app default `ideaName: ''`).
- [ ] Use `displayIdea`; where empty show nothing (no "Student Grant Proposal", no "No idea name").

### Task 4: Reports page
**Files:** ReportsView, new `src/components/common/AttemptsChart.jsx` (`<AttemptsChart series={attemptSeries(...)} />`, inline SVG: x = Attempt 1..n, y = 0–10, lines for Round 1 / Round 2 with legend).
- Stat cards: Total, Evaluated, Funded, Not funded.
- New filters: Evaluator (All / Arun Kumar R / Sakthivel S), Funding (All / Funded / Not funded).
- Selection = scope ∩ filters ∩ `isEvaluated`; non-evaluated startups appear greyed and unclickable in the one-startup picker; preview columns drop "Sanctioned", add "Funded".
- Downloads include a Funded / Not funded section split and are grouped by evaluator when one is chosen.
- [ ] Browser check: graph renders; picking "Sakthivel S" narrows the list; unevaluated startup not selectable.

### Task 5: Remove bootcamp
**Files:** utils.js (stage label "Registration"; history label for old key → "Registration"), AddApplicationModal, ExcelImportModal, AuthContext, dbStore (stop adding `bootcamp`), supabase.js, mergeService, WorkflowPipeline, Register, MyDashboard, README.
- [ ] `grep -rni bootcamp src` returns only the `STAGE_ALIASES` legacy mapping.

### Task 6: Save reports to Drive
**Files:** Create `database/drive-upload.gs`; Modify SettingsView (Drive upload URL field, stored in `db.settings.driveUploadUrl`), ReportsView ("Save to Drive" button), excelService (`buildSummaryWorkbookBase64(apps)`), README (setup steps).
- Apps Script `doPost(e)` decodes `{name, mimeType, base64}` and creates the file in folder `1uW33s_j7C4qc6xMVlOWj1HCdLxOsSglu`, returns `{ok, url}`. App POSTs with `Content-Type: text/plain` (avoids CORS preflight).
- [ ] Without URL: toast explains to set it in Settings.

### Task 7: Notifications inbox
**Files:** MyNotifications.
- Tabs All / Unread / Action needed (`type` warning|urgent or has link) with counts; one compact row per message (dot, type chip, title, date); click expands body and actions, marks read.
- [ ] Browser check as a student.
