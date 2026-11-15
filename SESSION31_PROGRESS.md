# InternSetu - Session 31 progress (UI/UX fixes)

Checks run: backend pytest (187 passed), web `tsc` + vitest (60 passed), mobile `tsc` + jest (50 passed).
NOT run: `next build`, a real browser, the Expo app on a device. Screens below need a manual look.

## DONE
**1. Login / registration (web)**
- "Don't have an account? Register" and "Already have an account? Login" now sit on one line, vertically centred (`.register-section`, globals.css bottom block).
- "Administrator sign-in" link removed (admins still sign in on the normal login page).
- Mobile number removed everywhere: backend schemas, routes, model, validators, migration `0007_drop_mobile.py`, web and mobile API types, login labels, translations (en/hi/mr/bn), tests. Login is email only.
  - Kept on purpose: the PMIS "documents to keep ready" list says "Mobile number that works for OTP". That is the official portal's requirement, not an InternSetu field.
- Illustration animations slowed about 2.2x (`lib/illustrations.ts`), floating orbs slowed.
- Left panel: brand mark, larger list cards, "Free to use / never store Aadhaar" note.
- Login, register and reset fit one screen on desktop/tablet (100dvh, clamp-based sizes, hero hides under 700px height). Phones scroll only if the screen is very small.

**2. Forgot / reset password (web)**
- Gap between "Change password" / "Create account" and "Send a new code" (`.form-secondary`).
- Reset and register validation: red field outline plus a message under each field (code, new password, email, name, privacy tick).
- Reset animation slowed (same illustration change).

**3. Profile / navigation**
- Title-case labels made sentence case: Profile setup, Internship preferences, Get recommendations, Edit skills, Edit preferences, Your recommendations.
- Unsaved edits: Edit profile now asks before leaving through the header (tabs, logo, logout) and warns on browser close (`lib/unsaved.ts`, `Header.tsx`).
- Active tab: already driven by the current path (`aria-current`); no change needed.

**4. Saved button**
- Heart replaced by a bookmark icon on web (`BookmarkIcon.tsx`) and mobile (`BookmarkIcon.tsx`). Buttons are centred; the aria-label changes to "Remove from saved" when saved.

**5. PMIS eligibility**
- "Can I apply to PMIS?" page (`/pmis-check`, public) now opens with "You can apply if / You cannot apply if" lists plus a disclaimer. Linked from login and register.
- PMIS rules: I first changed them to 21-24 / Rs 8 lakh from an older pilot-era FAQ. That was wrong for the current scheme. They are now back to **18-25, family income up to Rs 12 lakh, Rs 9,000 per month, 6 to 9 months**, which matches the current guidance you cross-checked. The lists also now say that final-year UG/PG students can apply with an NOC, and that MA/MSc/MCA/MTech holders are not excluded.
- Apply buttons (web: home, top matches, match modal; mobile: cards, match sheet, top matches) now show a self-declaration first (`ApplyGate.tsx`, mobile `applyGate.ts`). Wording says recommendations do not guarantee eligibility.

**Follow-up (same session)**
- **"What have you done?" grouped** (web and mobile): the 61 activity tiles are now 8 umbrella cards (Farming and village work; Shops, sales and customers; Driving, delivery and stock; Repair and making things; Oil, gas and building sites; Office, money and paperwork; Computers, data and media; Health, teaching and hospitality). Each card shows "n/total" picked; cards with picks open on their own; the first card starts open. Groups live in `backend/data/activity_skill_map.json` (`group` on each activity; labels in en/hi/mr/bn). The old "Show more activities" button is gone.
- **Mobile unsaved changes**: Edit profile asks before back, header tabs, logo and logout (`mobile/src/unsaved.ts`).
- **Mobile "who can apply" lists**: shown on the first screen of the PMIS check.

**Audit pass (section 6), partly done**
- Account (web): buttons show "Preparing... / Please wait... / Deleting... / Sending..." while busy; withdrawing consent now asks first; a wrong password or code is shown under the field. Same withdraw confirmation added on mobile.
- Global CSS: long text wraps instead of overflowing, 44px minimum button height, disabled and pressed states, consistent spacing between card text and buttons.
- Checked and left alone: every other web page already has loading and error handling.

**Round 3 (bug reports)**
- **Admin audit 500 error**: `relation "admin_audit_log" does not exist` means your Postgres database has not had its migrations applied (migration 0005 creates that table). Fix: in `backend`, with the venv on, run `alembic current` then `alembic upgrade head`. Migration 0007 was rewritten to check that each column, index and constraint exists, so it is safe on any database.
- **Show password**: one shared `PasswordInput` (Show / Hide, translated, `aria-pressed`) now used on login, register, reset password and delete account. On mobile the Show / Hide text is now translated too.
- **Capitalisation**: Education Level, Field of Study, College / Institution, Degree / Qualification (labels and summary page).
- **Zero skills in Edit profile**: shows a toast, an inline red warning under the Skills section, a red outline, and scrolls to it (web). Mobile shows an alert dialog.
- **Profile creation redesign (web and mobile)**: Education level decides what is asked.
  - Class 10: no degree, no field.
  - Class 12: no degree; "Stream or Subjects" optional.
  - ITI: degree optional, field optional.
  - Diploma, UG, PG, Doctorate: degree and field required (the matching engine uses them).
  - College / School is now optional for everyone. It was required but is not stored on the server and is not used in matching. The progress bar counts only the fields asked.

**Round 4 (web and mobile)**
- **Year of completion**: optional list (expected up to 6 years ahead, back 25 years) on profile creation and Edit profile; shown on the summary page. Saved to the server as `year_of_completion`. The matching engine does not score it yet; it is stored only.
- **Starter question** ("I'm in school / in college or training / finished studying"): shown first when creating a profile. It limits and preselects the education levels (school: Class 10/12, preselect Class 12; college: ITI to Doctorate, preselect Undergraduate; finished: all levels) and changes the year label. Returning users are not asked again. The answer is kept on the device only, no server field.
- **Completeness ring on Home**: percentage of required items (education level, degree/field when required, skills, city), plus tappable chips for what is missing, including optional ones (year, areas to explore). Hidden when everything is filled.
- **Bug fixed**: moving to a level with no degree or field (for example UG to Class 12) now clears the old degree and field on the server.

**Round 5: removals (supersedes the college and year items above)**
- **College / School field removed** from web, mobile, the summary page, the local profile and the translations. It was never stored on the server or used in matching.
- **Year of completion removed** everywhere: web, mobile, API schemas, database model and service code. Nothing in matching used it. New migration `0008_drop_year_of_completion.py` drops the column; run `alembic upgrade head` (0005 to 0008 will all apply on your database). The dataset files still contain the key and are simply ignored.
- The starter question and the completeness ring stay.
- Checks: backend 188 passed, web 60 passed plus `next build` succeeded, mobile 50 passed.

**Round 6**
- Login (web and mobile) now checks for a valid email before calling the server and shows a clear message; the web field is `type="email"`.
- `MOBILE_DEMO.md` (ways to show the mobile app) and `mobile/eas.json` (APK build profile; replace the placeholder Render URL).

## IN PROGRESS / NOT DONE
- **6. Audit**: still unchecked by eye: Admin, Consent and Privacy pages, mobile spacing, and text overflow in hi/mr/bn. This needs a browser or device.
- Mobile screens are type-checked and unit-tested only, not run on a device.

## NEXT
1. Run `npm run build` in web/ and look at login, register, forgot-password, pmis-check at 1366x768, 1920x1080 and a phone width.
2. PMIS duration: the dataset uses 6/9 months but the official FAQ says 12 months (note in pmis_rules.json). Decide and re-generate the dataset.
4. Finish the audit list (section 6) and mobile parity for the eligibility lists.
5. Apply migration 0007 on the live database (`alembic upgrade head`). It drops the `mobile` column.

## Round 7
- PMIS rules restored (see section 5). Offline fallback numbers in the web pre-check fixed. Mobile eligibility lists now read age and income from the server.
- Final results: backend 188 passed, web 60 passed and `next build` OK, mobile 50 passed.
