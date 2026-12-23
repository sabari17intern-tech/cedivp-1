# PPT-to-Drive, graph rule, duplicates, responsive — Plan

**Goal:** Graph only for startups with 2+ marks; one-click merge of exact duplicates; documents replaced by a PPT upload stored only in the CED Drive folder; bank details and approval letter number removed; whole app responsive; full live end-to-end test.

**Decisions (from the user's answers, 2026-12-23):**
- Graph shows when a startup has ≥ 2 attempts with marks (R1 + R2 counted together). Reports graph uses only those startups.
- "Combine exact same" = merge duplicate records. "Exact" = strong groups (same mobile / same email / already a team member). Name-only and idea-only groups stay "check" and are merged one by one. The admin presses the button.
- Documents: only a PPT (.ppt/.pptx/.pdf, ≤ 25 MB) uploaded through the Apps Script into a sub-folder per Grant ID inside the CED folder. No file and no file link is written to Supabase; the app lists files from Drive. Old saved pitch links stay visible as "Earlier link".
- Removed: consent letter, budget template, MSME certificate, bank proof, prototype slots; bank account section; approval letter number (funding = "Mark as funded" with a date, stored as `grant.approved = true`).
- E2E test on the live system with test records deleted afterwards.

## Tasks
1. **Helpers + tests** — `reportUtils`: `scoredAttempts`, `hasAttemptGraph`, `attemptTimeline`; `isFunded` accepts `grant.approved`. `mergeService`: `pickMainApp`, `mergeAllExact(db, groups)`.
2. **Charts** — `timelineChartSvg(timeline)` (one startup); Reports + summary PDF graph restricted to `hasAttemptGraph`; Drawer Evaluations tab and one-page PDF show the startup chart only when `hasAttemptGraph`.
3. **Drive PPT** — Apps Script `upload` (per-grant sub-folder, link-view sharing) and `list`; `driveService.uploadPpt / listPpts`; student My Documents = PPT upload; admin Documents = PPT status per startup from Drive; Drawer data tab = PPT list; MyDetails documents tab removed.
4. **Removals** — bank (Drawer, MyDashboard, notification template, new-record defaults), approval letter (modal, Drawer, GrantsDisbursement, MyGrant, PDF), other document slots.
5. **Duplicates** — "Merge all exact duplicates" in Applications duplicates panel with a typed confirmation.
6. **Responsive** — CSS breakpoints for page heads, grids, tables, drawer, modals, tabs; check 360 / 768 / 1024 / 1440 widths.
7. **Verify** — vitest, build, live E2E in the browser, delete test records.
