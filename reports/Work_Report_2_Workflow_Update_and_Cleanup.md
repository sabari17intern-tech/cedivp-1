# Work Report 2 — Workflow Update (Bootcamp) and Project Clean-up

**Project:** CED Grant Management web app (Innovation Voucher Programme, CED, Anna University)
**Date:** 22 December 2026
**Type of work:** Workflow change, bug fix, project clean-up, full retest

---

## 1. Summary

| Item | Result |
|---|---|
| Workflow updated | Bootcamp removed as a separate step. Students register after the bootcamp and go straight to CED Evaluation (10 steps instead of 11) |
| Old data | Records saved under the old Bootcamp stage moved to Registration automatically. Nothing lost |
| Bug fixed | 1 (records with an old stage name dropped back to Registration) |
| Project folder cleaned | 28 old / duplicate files removed (backed up in a zip first) |
| Full retest | 75 of 75 checks passed, 0 app errors |
| Production build | **Passed** |

---

## 2. Workflow change: Bootcamp is no longer a separate step

The programme has changed: **all students now register only after attending the bootcamp.**

- **Old flow:** Registration → Bootcamp → CED Evaluation → … (11 steps)
- **New flow:** Registration (after Bootcamp) → CED Evaluation → … (10 steps)

What was changed:
- The Bootcamp stage is removed from:
  - the pipeline;
  - the application window;
  - the stage filters;
  - the "Add application" and Excel import screens;
  - the reports.
- One click on **Advance Next Stage** now moves a new registration straight to CED Evaluation (Round 1 pitching).
- Records saved under the old "Bootcamp" stage move to Registration automatically. Nothing is lost.
- Old history entries still display as "Bootcamp (old step)".
- Every new record, whether registered, added by the admin or imported from Excel, is marked "bootcamp attended".
- Wording updated:
  - the Register page says "Register after attending the CED bootcamp";
  - a student's Home page says "You have registered after the bootcamp … CED will then invite you for Round 1 pitching";
  - the admin to-do list says "waiting for Round 1 pitching".
- The Excel import template no longer has the "Bootcamp Attended" column.


---

## 3. Project folder clean-up

- **28 files removed from the project folder.** They were first saved in a backup zip outside the project, so they can be recovered if ever needed:
  - 10 old or duplicate SQL scripts, most of them full copies of the student data;
  - the old single-file version of the app;
  - 13 one-off helper and old test scripts;
  - 2 duplicate logo files;
  - 2 documents the app does not use.
- The two database set-up scripts still needed are kept in a new `database/` folder:
  - `schema.sql`, which sets up the tables (no student data inside);
  - `enable_realtime.sql`, which is optional.
- An unused test library was removed from the project's dependencies.
- The README was rewritten. The old one gave the wrong password rule and the wrong number of stages.
- The project folder now contains only: `src/`, `public/`, `database/`, the config files, the README and the reports.


---

## 4. Bug fixed

| Problem | Fix |
|---|---|
| Records with the old stage name "edi_forwarding" were converted to a stage that does not exist, so they dropped back to Registration | They now go to Grant Review (EDI), as intended |

---

## 5. Retest after the change

The whole application was tested again from start to end after these changes. It ran in a real browser, with the live cloud database blocked so that no real student data was touched.

| Part | What was checked | Passed |
|---|---|---|
| 1 | Student registration, sign-in, Home, My Details, Documents, Grant, Notifications, Profile, sign out | 14 / 14 |
| 2 | Admin: duplicates and merge, **stage list without Bootcamp**, **one click Registration → CED Evaluation**, Round 1 first and second attempts, Round 2, grant and Phase 1, notices, Meet link, 12 report types, add application, Excel import, trash and restore, backup, all 11 admin pages | 35 / 35 |
| 3 | Team member sign-in after merge, leader view, all student pages, sign-out protection | 15 / 15 |
| 4 | Google Meet button for Round 1 students, **Pipeline shows 10 stages starting "Registration (after Bootcamp)"**, **Register page wording**, all pages at 320 / 375 / 768 / 1440 px | 11 / 11 |
| | **Total** | **75 / 75** |

Other checks:
- Old Bootcamp records moved to Registration on the built-in data: 1 record moved, none lost.
- Stage numbering, progress percentages and labels checked for every old and new stage name.
- The production build completed successfully.
- App errors in the browser console: **0**.

---

## 6. Still to do before wide public use

These were **not changed** in this update, and are listed in Work Report 1:

- Login security:
  - the browser-only session can be edited to gain admin access;
  - passwords are guessable.
- The cloud database is open to the public key. Row-level security rules are needed.
- The built-in sample data contains 2 bank account numbers.
- One final live check of saving to the cloud database, using a single test entry that is deleted afterwards.
