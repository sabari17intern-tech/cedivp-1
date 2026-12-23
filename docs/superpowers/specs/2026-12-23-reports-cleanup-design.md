# Reports, money removal, Drive and bootcamp cleanup — design

Approved by the user on 2026-12-23 ("allow" to the proposed defaults).

## Intent
The admin side should stop talking about money, report on pitching results (who scored whom, per attempt, funded or not), and save generated reports in the shared Drive folder. Bootcamp is no longer part of the process.

## Goals (user's 11 points)
1. No rupee amounts / "grant money" figures anywhere (sanctioned, requested, ₹3,00,000, 40/40/20%).
2. Reports page: no "Sanctioned" card or column.
3. One graph per selection: x-axis = attempt number (1, 2, 3…), y-axis = marks out of 10, one line per round (Round 1, Round 2).
4. Show founder name only; never the placeholder "Student Grant Proposal".
5. Generated report files (PDF/Excel) can be saved to Drive folder `1uW33s_j7C4qc6xMVlOWj1HCdLxOsSglu`.
6. The graph sits in the Reports page.
7. Report downloads only for evaluated students (at least one scored attempt); others excluded and shown greyed in the picker.
8. Notifications page redesigned as a compact inbox: All / Unread / Action needed tabs, one row per message, click to expand.
9. Reports can be filtered by evaluator (Arun Kumar R / Sakthivel S / everyone), using each attempt's `by` field.
10. Reports split Funded / Not funded. Funded = stage at Voucher 1 or later.
11. Remove bootcamp wording and the hidden `bootcamp` field across the app.

## Non-goals
- Grant ID and programme name ("CED Grant") stay.
- Students' own files keep using pasted Drive links (not uploaded by the app).
- Stage workflow itself (phases, vouchers) is unchanged apart from wording.

## Approaches for Drive (point 5)
- **A. Google Apps Script web app (chosen).** User deploys a small script under their Google account that receives a file and saves it into the folder; the app POSTs the generated file to its URL (set in Settings). No OAuth in the app, no secrets in the repo.
- B. Google Drive API with OAuth in the browser — needs a Google Cloud project, consent screen, client ID; heavier for the user.
- C. Supabase Edge Function with a service account — needs server secrets and a Cloud project; most setup.

## Builder's calls
- Graph drawn as inline SVG (no new chart dependency).
- PDF for Drive is produced with jsPDF (already a dependency) as a summary file; Excel via existing xlsx export returning bytes.
- Apps Script source and setup steps live in `database/drive-upload.gs` and the README.
