# Studytrail • Supabase edition

**Studytrail is for personal use only for now.**

Use Node.js 24. Run npm ci, npm test, then npm run dev. To preview the production build run npm run build followed by npm run preview.

## Enable accounts
1. Choose a dedicated Supabase project. In its SQL editor run setup.sql once. It creates studytrail_profiles with owner-only row policies. If the table already exists inspect it before proceeding.
2. In Authentication enable Email signup. Set Site URL to your HTTPS site and allow its exact redirect URL including the path and trailing slash. For local testing allow http://localhost:5173/ too.
3. Copy the project URL and public publishable key into public/config.js before building. Alternatively set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in your host build settings. Never put a database password, service role or secret key here.
4. Build and publish dist only. For the prebuilt bundle edit config.js in that bundle directly and upload the extracted files to a static HTTPS host. No build needed for that route.
5. Create an account, confirm email if prompted and sign in. Export your old tracker backup, then Import on the signed-in workspace. Import replaces current progress. Guest data stays separate.
6. Check a course and wait for Synced with Supabase before leaving. Log in on a second device and verify the same course and notes. Refresh checks run on focus and every ten seconds. If two devices save overlapping changes, export unsynced work before loading the cloud copy. Reapply missing changes manually. Offline account edits are in memory until synced. Do not sign out or close the tab with pending edits.

## Features
The heatmap counts checked tasks, weekly check-ins and bonus practice by local date. Unchecking removes the event. Past progress without dates is not backdated. Rename steps in Notes or append personal goals. Certificates store details and optional links. Timer and theme are local. DataCamp completion is manual.
