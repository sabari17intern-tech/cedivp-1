# CED Grant Management — Anna University

Web app (installable PWA) for the **Innovation Voucher Programme (IVP)** run by the
Centre for Entrepreneurship Development (CED), Anna University.

## Workflow

The pipeline starts at Registration:

1. Registration
2. CED Evaluation — Round 1 pitching (Arun Kumar R), Round 2 (Sakthivel S); every attempt is kept (1st, 2nd …)
3. Data Collection
4. CED Final Evaluation
5. Grant Review (EDI)
6. Voucher 1 (approval / sanction)
7. Phase 1 → 8. Phase 2 → 9. Phase 3 grant release
10. Voucher 2 (completed)

## Main features

- **Admin:** pipeline, applications, merge duplicate / same-team registrations, evaluations with
  Google Meet links for pitching, grants and phase releases, notices, reports (all / day / month /
  startup × summary / one-page / detailed, Excel or PDF), Excel import, trash and restore,
  weekly automatic backup.
- **Students:** Home with the next step and marks per attempt, Join Google Meet button, My Application,
  My Team, Documents (Drive links), Grant, Notifications, Profile. Team members sign in with their own number.

## Sign-in

- **Admin:** username `admin`, password `admin123`
- **Student / team member:** own mobile number; password = last 3 digits of the number + `@ced`
  (e.g. `9876543210` → `210@ced`)

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production files in dist/
```

Copy `.env.example` to `.env` and fill in the Supabase URL and anon key.

## Database (Supabase)

- `database/schema.sql`: creates the tables (run once in the Supabase SQL editor).
- `database/enable_realtime.sql`: optional; streams changes made in the Supabase dashboard to the app.
- The live data is stored in `ivp_app_state` row `id = 1`. The weekly backup copy is stored in row `id = 2`.

## Pitch decks and reports on Google Drive

Students upload their pitch deck (PPT, PPTX or PDF, up to 25 MB) on the **Pitch Deck** page. The file goes
straight into the shared CED folder (`https://drive.google.com/drive/folders/1uW33s_j7C4qc6xMVlOWj1HCdLxOsSglu`),
in a sub-folder named after the Grant ID. Nothing about the file is stored in Supabase: the student page, the
admin **Pitch Decks** page and the startup drawer read the list from Drive each time.
Reports → **Save Excel to Drive** puts report files in the main folder.

One-time set-up:

1. Open <https://script.google.com> with an account that can edit that folder → **New project**.
2. Paste the contents of `database/drive-upload.gs`.
3. **Deploy → New deployment → Web app**: *Execute as* **Me**, *Who has access* **Anyone**. Authorise it.
4. Copy the Web app URL (ends in `/exec`) and paste it in the app under **Settings → Google Drive**.

After changing the script later: **Deploy → Manage deployments → Edit → New version**.

Anyone holding that URL can add files and see the list of pitch-deck links (not delete anything), and uploaded
decks are set to "anyone with the link can view" so reviewers can open them. Keep the URL in Settings only.

## Tests

```bash
npm test           # report helpers, graph rule, duplicate merge, Drive helpers
```

## Folder layout

```
database/   Supabase set-up scripts
public/     logo, PWA manifest, service worker
src/        React app (pages, components, services, context)
```

## Deploy

Netlify (`netlify.toml`) runs `npm run build` and publishes `dist/`.

---
© Centre for Entrepreneurship Development (CED), Anna University, Chennai.
