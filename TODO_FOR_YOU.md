# Things only you can do (needs network / devices / people)

Updated in session 14 (7 Nov 2026). **Follow `USER_STEPS.md` first; this file is the older checklist.** Do these in order.

## 1. Run the three test suites first
```
cd backend && pip install -r requirements.txt && pytest
cd web     && npm ci && npx tsc --noEmit && npx vitest run && npx next build
cd mobile  && npm ci --legacy-peer-deps && npx tsc --noEmit && npx jest
```
Last known good (session 12): backend 199 pass, web 17 vitest + next build, mobile 13 jest.
Sessions 10 and 11 ran all of these in a networked sandbox and fixed what failed, so the old "not type-checked" warning no longer applies. Run them once on your machine to confirm.

## 1b. Quick manual look (web + a real phone)
- Skills page (web + mobile): groups open/close, Clear all works, search opens groups.
- Sign-up code, forgot password, and **delete account by emailed code**: with no SMTP the code appears in the server log (search "EMAIL (dev mode"). Sign-up also needs that code.
- Switch to Bengali (বাংলা) and skim the screens for clipped buttons or missing fonts.
- Optional: put SMTP settings in `backend/.env` to send real emails.

## 2. Still not built (tracker items)
| Item | What to do |
|---|---|
| Mobile live offline banner (#42) | **Built (session 12)**. You: test on a phone (turn on airplane mode: a yellow bar should appear) |
| #13 more languages | **Bengali done (web, mobile, backend; session 10).** You: ask one Bengali speaker to skim ~20 screens. Next languages te/ta/gu: ask me to continue |
| #14 voice | **Read-aloud on result cards built (session 12).** You: on a real phone check that Hindi, Marathi and Bengali voices exist (Android: Settings > Text-to-speech); if not, install the voice data. Still to build: read-aloud on other screens, voice input |
| #15 icon-led screens | **Built for the main screens (session 13).** You: open web on laptop and phone width and the app on a phone; check pictures, tile sizes, Bengali/Hindi text fit, Read aloud button. Show 2-3 people aged 18-25; note where they hesitate; send me screenshots of anything ugly |
| #17 email sign-up code | **Built (session 14).** Needs SMTP keys; without them nobody can register on a public site (see USER_STEPS.md step 3) |
| #18 low bandwidth (rest) | offline copy, manifest and a static-file service worker are done; you: test with DevTools "Slow 3G" and "Offline", and check the Lighthouse PWA score |
| #19 accessibility (rest) | code pass done (see WORK_LOG part 5). You: run Lighthouse (Chrome DevTools > Lighthouse > Accessibility) on login, skills, results pages and send me the report; do a 15-min TalkBack pass; decide the dark-theme teal contrast |
| #16, #37 | real-user comprehension test and pilot (5-20 people) |
| Hindi/Marathi/Bengali review | a native speaker should review all hi/mr text added in sessions 4-9 and all bn text from session 10 |

## 3. Decisions still open
- Keep the "Eligible / Not eligible" wording, or change it (decide after user test).
- Confirm the 35/20/20/25 weights after human labels (#24).

## 4. Languages (decided: Bengali, Telugu, Tamil; Gujarati optional)
Follow `docs/ADDING_A_LANGUAGE.md`. Note in your final report: "bn (done), te/ta/gu (planned) are machine-translated and not reviewed by native speakers; only Hindi was checked."

## 5. Real-user test sheet (you will run this)
For each of 5-10 people (15 min): note (a) seconds from opening the app to first result, (b) the screen where they hesitated or stopped, (c) anything they misread, (d) would they trust/apply (yes/no, why). Do not help unless they are stuck for 30 seconds; write down when you helped.
