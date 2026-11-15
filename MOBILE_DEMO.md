# Showing the mobile app (no store deployment)

The app talks to the backend through one address: `EXPO_PUBLIC_API_URL` (see `mobile/.env.example`).
It is read when the app is started or built, so change it, then restart Expo or rebuild.
Browsers need CORS; native apps do not, so no backend change is needed.

## Which way to show it
| Way | Phone needed | Works on any network | Setup time | Voice input (mic) |
|---|---|---|---|---|
| A. Android emulator on your laptop | no | yes (all on the laptop) | 0 min, you already have it | no |
| B. Expo Go on a phone | yes | needs same Wi-Fi, or tunnel | 5 min | no |
| C. Installable APK (Android) | yes | yes | 20-30 min once | yes |
| iPhone | yes | - | Expo Go only; a real iOS install needs an Apple developer account | no |

Voice input is a native module that Expo Go does not contain. In Expo Go the mic button simply does not appear.

## A. Emulator (safest for a projector)
1. Start backend: `uvicorn app.main:app --host 0.0.0.0 --port 8000`
2. In `mobile/.env`: `EXPO_PUBLIC_API_URL=http://10.0.2.2:8000` (10.0.2.2 is the laptop, seen from the emulator)
3. `cd mobile && npx expo start`, press `a`. Or `npm run android`.

## B. Expo Go (internal: your own phone)
Backend on your laptop:
1. Find your laptop's IP (`ipconfig`, the Wi-Fi IPv4 address), phone and laptop on the same Wi-Fi.
2. Start backend with `--host 0.0.0.0` and allow port 8000 in Windows Firewall.
3. `mobile/.env`: `EXPO_PUBLIC_API_URL=http://<laptop-ip>:8000`
4. `npx expo start`, scan the QR with Expo Go (Android) or the Camera app (iPhone).
If college Wi-Fi blocks device-to-device traffic, use your phone's hotspot for the laptop, or run `npx expo start --tunnel` (the backend still needs to be reachable: use the Render URL below).

Backend on Render (works from any network, best for others to try):
`EXPO_PUBLIC_API_URL=https://<your-service>.onrender.com`, then restart Expo. Open the Render URL in a browser 1-2 minutes before you start, because the free plan sleeps.

Your laptop must stay on and running Expo the whole time. Expo Go must support the project's Expo SDK (58); if your phone's Expo Go is older or newer and refuses the project, use A or C.

## C. APK anyone can install (external: examiners, friends)
Needs a free Expo account. The backend must be on Render over HTTPS: Android blocks plain `http://` in installed apps.
1. Put your real Render address in `mobile/eas.json` (`EXPO_PUBLIC_API_URL`).
2. `npm i -g eas-cli`, `eas login`, then in `mobile/`: `eas build:configure` (accept defaults)
3. `eas build -p android --profile preview` (a cloud build; the free queue can take a while)
4. Open the link or QR it prints on the phone, download the APK, allow "install unknown apps".
The API address is fixed inside the APK. If the backend address changes, build again.
Alternative with Android Studio: `npx expo run:android --variant release` builds an APK on your laptop (also needs the HTTPS Render address).

## Before any demo
- Run `alembic upgrade head` on the database the backend uses.
- Register a test account and finish its profile beforehand, so you can show Home and Saved quickly.
