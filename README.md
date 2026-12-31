# Studytrail

**Studytrail is for personal use only for now.**

## Local workspace

Use Node.js 24. From PowerShell in this folder run

```powershell
npm.cmd ci
npm.cmd run dev
```

Open the URL Vite prints. Use the same browser profile, hostname and port to find your data again. The default workspace requires no credentials. Settings → Account & original tracker opens the older tracker separately. Changes do not sync between them.

### Goals and roadmaps

The first launch includes the DataCamp [Associate Data Scientist in Python](https://www.datacamp.com/tracks/associate-data-scientist-in-python) sequence and a separate long-term plan. For a new goal, open My Goals → New goal, enter a name and provider, then select a source. The DataCamp template button starts a prefilled draft.

- Use Manual to add items. Choose a course or module in Parent. Open a roadmap to edit, move, bookmark or duplicate items. Drag onto another item to reorder among its siblings. Up and Down work with a keyboard.
- Paste text with Course, Chapter, Module, Lesson or Project headings and bullet lists. Click Preview and check flagged lines. Include estimates like 30 min or 1 hour. URLs are references only.
- Choose CSV for the downloadable sample. Use course,module,lesson,type,duration,url,description,optional headers. Numeric durations are minutes. JSON accepts exported goal files or Studytrail item arrays. Curriculum import creates fresh IDs and clears completion. Settings can also import a goal as a reusable template.
- Choose study days and weekly minutes. Generation uses one daily allocation per unknown duration. Review the estimate before saving. Select Primary to feature it on the dashboard. Change it later in Actions. A completed roadmap does not award a credential. Record earned certificates separately.

Check off required leaf activities to update progress. A study plan checkbox tracks the scheduled block independently. End and save a focus session to record time. Sessions count on the date saved. The timer uses timestamps and caps time at the selected duration. Reminders run while the app is open.

### Backups

Settings → Export all downloads a versioned JSON snapshot. Treat backups as private. Settings → Restore JSON backup validates a local or legacy backup and shows counts. Merge retains existing records by ID and current preferences and timer. Replace overwrites the workspace after confirmation. Export first, especially before importing legacy data with matching goal IDs. A goal export is useful for reusing a curriculum. Use the full backup for restoring progress.

The browser repository uses studytrail:v2. First load looks for studytrail-guest-v2 then trailAssociate27, preserves the original keys, copies the source to studytrail:v2:original and validates converted data before writing. A storage warning means edits may only exist in memory. Export before leaving. Avoid editing in multiple tabs. A reset affects the current workspace only.

### Development

Run npm test for frontend tests. Run npm run build for strict TypeScript and Vite, followed by npm run test:browser for a headless Edge smoke test of the built app on localhost port 4189. The separate test:database command executes SQL in a temporary PGlite database. It is excluded from frontend tests.

For a future cloud version, keep the versioned format, add ownership checks and revision conflicts in a separate repository adapter, and require explicit opt-in before transferring local records.

## Original tracker account setup
1. Choose a dedicated Supabase project. In its SQL editor run setup.sql once. It creates studytrail_profiles with owner-only row policies. If the table already exists inspect it before proceeding.
2. In Authentication enable Email signup. Set Site URL to your HTTPS site and allow its exact redirect URL including the path and trailing slash. For local testing allow http://localhost:5173/ too.
3. Copy the project URL and public publishable key into public/config.js before building. Alternatively set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in your host build settings. Never put a database password, service role or secret key here.
4. Build and publish dist only. For the prebuilt bundle edit config.js in that bundle directly and upload the extracted files to a static HTTPS host. No build needed for that route.
5. Create an account, confirm email if prompted and sign in. Export your old tracker backup, then Import on the signed-in workspace. Import replaces current progress. Guest data stays separate.
6. Check a course and wait for Synced with Supabase before leaving. Log in on a second device and verify the same course and notes. Refresh checks run on focus and every ten seconds. If two devices save overlapping changes, export unsynced work before loading the cloud copy. Reapply missing changes manually. Offline account edits are in memory until synced. Do not sign out or close the tab with pending edits.

## Original tracker features
The heatmap counts checked tasks, weekly check-ins and bonus practice by local date. Unchecking removes the event. Past progress without dates is not backdated. Rename steps in Notes or append personal goals. Certificates store details and optional links. Timer and theme are local. DataCamp completion is manual.
