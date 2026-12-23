# Work Report 1 — Features, Fixes and Testing

**Project:** CED Grant Management web app (Innovation Voucher Programme, CED, Anna University)
**Date:** 22 December 2026
**Type of work:** New features, removal of unused parts, bug fixes, full end-to-end testing

---

## 1. Summary

| Item | Result |
|---|---|
| New features added | 4 (merge duplicate registrations, team sign-in, Google Meet join, weekly automatic backup) |
| Unused features removed | 6 (email OTP login, reset password, delete notification, old report and dashboard helpers, 2 unused database scripts) |
| Bugs fixed | 11 |
| End-to-end checks run | 75 — **all passed** |
| App errors during testing | **0** |
| Production build | **Passed** |

The workflow change (Bootcamp step) and the project folder clean-up are described in Work Report 2.

---

## 2. New features

### 2.1 Merge duplicate or same-team registrations (Admin → Applications)
- The app now finds registrations that look like the same person or the same team:
  - same phone number;
  - same email;
  - same name or same startup name.
- They are shown in a **"possible duplicate registrations"** panel with three options: **Review**, **Merge…** and **Not a duplicate**.
- The admin can also tick two or more rows and press **"Merge N into one"**.
- The merge window shows, in plain words, what will happen before anything changes:
  - which record is kept;
  - which people become team members;
  - which marks and documents are combined.
- The admin must type **MERGE** to confirm, so a merge cannot happen by accident.
- What the merge does:
  - fills blank fields in the kept record;
  - combines pitching attempts in date order (1st, 2nd, …);
  - keeps the furthest stage reached;
  - combines documents, notes and history;
  - moves the extra records to **Trash** (marked "Merged into …"), so nothing is lost.

### 2.2 Team sign-in works after a merge
- Every team member signs in with **their own mobile number**.
- They see their **own name**, and they see the team's application, marks and grant.
- The sidebar shows the role as **"Team Member"**.
- **My Team** lists the leader and every member once, and marks the signed-in person as "(you)".
- A team member can edit only their own details, not the leader's.
- On the admin side:
  - the application window's Team tab now has a **Remove** button;
  - the same phone cannot be added twice, or added to two teams.

### 2.3 Google Meet link for pitching
- **Admin → Evaluations** has a new **"Pitching on Google Meet"** card for:
  - Round 1 (Arun Kumar R);
  - Round 2 (Sakthivel S).
- The admin pastes the Meet link and sets the date, time and who should see it:
  - students waiting for Round 1;
  - students waiting for Round 2;
  - all students.
- The Round 1 link is already filled in: `https://meet.google.com/vhm-gqno-jtd`.
- Students in that group see a **"Join pitching (Google Meet)"** button on their Home page and a **"Join meeting"** button in Notifications.
- The button disappears once the date has passed, or once the student has moved past that round.

### 2.4 Weekly automatic backup
- When an admin is signed in, the app takes a full backup **once every 7 days**.
- Each backup is stored in three places:
  - in the browser (the last 8 copies are kept);
  - as a copy in the cloud database, stored separately from the live data;
  - optionally as a JSON file downloaded to the computer ("also save to this computer" switch).
- **Admin → Settings** shows:
  - the last and next backup dates;
  - a **Back up now** button;
  - every saved copy, with **Download**, **Restore** and **Delete**.
- Before any restore, the app automatically takes a fresh backup first.

---

## 3. Removed (not in use)

- Email / OTP login. Its code had a hard-coded test code and could give admin access to any "admin@" email, so it was a security risk.
- Reset password screen and logic.
- The unused "delete notification" option in the student portal.
- Old helper code left over from the previous reports and dashboard.
- Two unused database scripts for OTP and email login. Copies were kept before deleting.
- The "Email login history" card in Settings.

---

## 4. Bugs fixed

| # | Problem | Fix |
|---|---|---|
| 1 | A co-founder signing in could see the leader's name, or end up with a separate empty profile | Sign-in now recognises team members and shows their own name on the team's application |
| 2 | My Team could list the same person twice | Members are matched by phone and listed once |
| 3 | Deleted (trashed) applications came back after the cloud data reloaded | Trashed records are now skipped when loading, and removed from the cloud table as well |
| 4 | Old "system" notices were shown to every student | They are now shown only to the student they belong to |
| 5 | The same person registering 3 times was not grouped as one duplicate | Duplicate detection now links records that share a phone, email or team member |
| 6 | The backup card did not refresh after a backup | The card now updates as soon as a backup finishes |
| 7 | The cloud save of a new applicant always reported "success", even when it failed | Each save step is now checked, and real failures are reported |
| 8 | After registering, the screen always said "Saved Live in Supabase", even when offline | It now says either "Saved to the CED database" or "Saved on this device only — please sign in again when you are online" (found during testing) |
| 9 | A new application could get the same ID as one in Trash (two records "GRT-…-190") | IDs now skip every number that is live or in Trash. This applies to registration, admin "Add application" and Excel import (found during testing) |
| 10 | Excel import could create duplicate member IDs | It now uses the same unique-ID rule |
| 11 | "Restore JSON" in Settings replaced all data without asking | It now asks for confirmation and saves to the cloud immediately |

---

## 5. Earlier improvements in this same piece of work

- **Name and phone mix-up between students fixed:** when one student signed in, another student's name could appear.
- **Reports simplified:**
  - choose **all**, **one day**, **one month** or **one startup**;
  - then choose a **Summary**, **One-page** or **Detailed** report;
  - each report downloads as Excel or prints as PDF.
- **Pitching marks per attempt:**
  - the admin window shows Round 1 marks as First attempt, Second attempt and so on, each with its own marks and result;
  - the student's Home page shows the same.
- **Admin menu simplified:** pages grouped into 6 clear sections.
- **Student portal simplified:** Home shows the current step, the marks per attempt and what to do next.
- **Responsive layout:** every admin and student page fits phones (320 px and up), tablets and desktops with no sideways scrolling.

---

## 6. End-to-end testing

**How it was tested:**
- The full app was run in a real browser (Chromium, through Playwright), using sample test data on a test computer.
- The connection to the live cloud database was **blocked during testing**, so no real student data was read, changed or created.
- All test data, test downloads and test backups were deleted afterwards.

### Part 1 — Student registration and portal (14 checks, all passed)
- New registration (team leader), and a second registration of the same team by a co-founder.
- Registering the same phone again is blocked. A wrong password is rejected.
- Sign-in, Home page, editing My Details, adding a document link.
- My Grant, Notifications and Profile pages. Sign out.

### Part 2 — Admin workflow (35 checks, all passed)
- Wrong admin password rejected; admin sign-in.
- Duplicate panel found the same-team registrations; the merge window explained the changes; the merge completed (extra record moved to Trash, co-founder added to the team).
- The application window's stage list has no separate Bootcamp step, and **one click moves Registration → CED Evaluation**.
- Round 1 marks: **first attempt 6/10 (pending)**, then **second attempt 10/10 (selected)**. Both appear in the application window.
- Round 2 marks saved; the stage moved to Data Collection.
- Grant of ₹2,00,000 sanctioned, split 40 / 40 / 20. Phase 1 released with a UTR number.
- Team tab shows the leader and the merged co-founder.
- Notice sent to all students; Round 1 Google Meet link saved.
- **Reports: 12 combinations** (all / day / month / startup × summary / one-page / detailed) → 12 Excel files and 12 PDF reports generated.
- Admin added an application by hand and it got a new unique ID. The Excel import window opens.
- Move to Trash and Restore from Trash worked, and the restored record appears only once.
- **Back up now** saved a copy in the browser and downloaded the JSON file.
- All 11 admin pages open correctly.

### Part 3 — Team sign-in after merge (15 checks, all passed)
- The co-founder signs in with their own number, sees their own name, lands on the leader's application, and is shown as "Team Member".
- The co-founder sees the grant amount and Phase 1 release, and My Team lists both people.
- The leader signs in and sees the co-founder in My Team.
- Home shows the First and Second attempts. All student pages open.
- After sign-out, admin pages cannot be opened.

### Part 4 — Meet link, new workflow wording and screen sizes (11 checks, all passed)
- The Home page shows "First attempt" and "Second attempt" with marks.
- A student waiting for Round 1 sees **Join pitching (Google Meet)**, and it opens `https://meet.google.com/vhm-gqno-jtd`. The notice with "Join meeting" is visible.
- The Join button is hidden for a team that has already passed Round 1, as intended.
- The Pipeline shows 10 stages starting with "Registration (after Bootcamp)", and the Register page tells students to register after the bootcamp.
- **All 7 student pages and all 11 admin pages fit at 320, 375, 768 and 1440 px** with no sideways scrolling.

### Other checks
- Old records saved under the Bootcamp stage are moved to Registration automatically (checked on the built-in data: 1 record moved, none lost).
- A separate offline test of the merge logic on a copy of the data passed: attempts were combined in the right order, and the co-founder resolved to the leader's application.
- The production build (`vite build`) completed successfully.
- **App errors in the browser console during all test runs: 0.** The only console messages were the deliberately blocked cloud-database requests.

**Total: 75 of 75 checks passed** (final run, after the workflow change and folder clean-up).

Note: in an earlier run, 5 checks failed. All 5 were mistakes in the test script (wrong page or wrong user checked), not app faults. The script was corrected, and every check passed in the final run.

---

## 7. Known limitations / recommended next steps

These are **not fixed** in this round and should be planned before wide public use:

1. **Login security:**
   - the signed-in session is kept only in the browser, so a technical user could make themselves admin;
   - student passwords follow a guessable pattern (last 3 digits of the phone + "@ced");
   - recommended: move to Supabase Auth.
2. **Database access rules:** the cloud database currently allows open access with the public key. Row-level security rules should be added.
3. **Sample data:** the built-in sample data includes 2 bank account numbers. They should be removed from the app bundle.
4. **Testing was done with the cloud blocked:** saving to the live cloud database should get one final check with a single real test entry, which is then deleted.
5. The Google Meet link is pasted by the admin. The app does not create Meet links automatically, because that would need a Google Workspace integration.
