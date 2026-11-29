# InternSetu Mobile (Expo / React Native, TypeScript)

Mobile client for the InternSetu backend: light and dark theme, English / Hindi / Marathi / Bengali, internship discovery, match check, profile editing.

## Run
1. Start the backend first (see `backend/README.md`: database, `alembic upgrade head`, `load_datasets --all`).
   For a physical phone start it with `uvicorn app.main:app --host 0.0.0.0 --reload`.
2. `npm install`, copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL`
   (Android emulator `http://10.0.2.2:8000`, iOS simulator `http://localhost:8000`, phone `http://<PC-LAN-IP>:8000`).
3. `npx expo start` (press `a` for Android). The microphone button needs a development build (`npm run android`), not Expo Go.
4. `npm run typecheck` checks types, `npm test` runs the Jest tests.

## Screens (`src/screens`)
Login, Register (email code), ForgotPassword, Consent, then Profile (education), Skills, Preferences (home city, nearby / selected cities / anywhere, domains) and Recommendations.
Home is Discover (All / Suitable for me, search, sector and city filters, Check match). Also Saved, EditProfile, Account (export data, withdraw consent, delete account) and PmisCheck.
After login a confirmed profile opens Home; a draft profile opens Profile.

## Code map
`App.tsx` fonts, session restore, navigation, theme. `src/api.ts` backend client. `src/store.ts` profile names to ids. `src/taxo.ts` taxonomy cache.
`src/theme.ts` colours and ThemeProvider. `src/i18n.tsx` translations (`t("English text")`, English fallback). `src/components/` shared UI. `assets/` logo, icons, hero.

## Notes
Data is synthetic and labelled as demo data; Apply opens the official PMIS portal. Admin features are web-only.
Not yet tested on a real phone. Still to add: more languages (Telugu, Tamil, Gujarati) and artwork for the consent and PMIS check screens.
