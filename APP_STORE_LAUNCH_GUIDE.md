# NI Roads 3D — Google Play & Apple App Store Launch Guide

NI Roads 3D is configured with **Capacitor** (`capacitor.config.json`, `package.json`, `scripts/build-mobile.mjs`) so the exact same web app—including all **32,697 bundled Northern Ireland roads** across all 6 counties, **151 spaced landmarks & shops**, **142 achievements**, **Level 1–100**, **Privacy Policy** (`privacy.html`), **Terms of Use** (`terms.html`), and **in-app Delete Account**—packages cleanly into native **Android (`.aab`)** and **iOS (`.ipa`)** builds.

---

## 1. One-Time Setup

```bash
npm install
npm run build:mobile
```

`npm run build:mobile` copies all production files (including `js/data/counties/*.json`) into `./www`.

---

## 2. Android (Google Play Store)

```bash
npx cap add android
npm run cap:android
```

1. In `android/app/src/main/AndroidManifest.xml`, ensure these permissions are present:
   ```xml
   <uses-permission android:name="android.permission.INTERNET" />
   <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
   <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
   ```
2. In Android Studio: **Build → Generate Signed Bundle / APK → Android App Bundle (`.aab`)**.
3. Upload the signed `.aab` in **Google Play Console**.
4. Privacy Policy URL: `https://morgan640.github.io/ni-roads-3d/privacy.html`

---

## 3. iOS (Apple App Store — requires macOS + Xcode)

```bash
npx cap add ios
npm run cap:ios
```

1. In `ios/App/App/Info.plist`, add the required location usage string:
   ```xml
   <key>NSLocationWhenInUseUsageDescription</key>
   <string>NI Roads 3D uses your location while walking to lift the Fog of War, track completed Northern Ireland streets, and discover nearby landmarks.</string>
   ```
2. Set your Apple Developer Team & Signing Certificate in Xcode (**Signing & Capabilities**).
3. In Xcode: **Product → Archive → Distribute App → App Store Connect**.
4. Privacy Policy URL: `https://morgan640.github.io/ni-roads-3d/privacy.html`
5. Support URL: `https://github.com/Morgan640/ni-roads-3d`

---

## 4. Store Compliance Checklist (Already Built In)
- [x] **No debug/tester modes** in production UI or code.
- [x] **In-app Account Deletion** (`Menu → Settings → Account → Delete Account`) — satisfies Apple Guideline 5.1.1(v) and Google Play User Data Policy.
- [x] **Privacy Policy & Terms of Use** linked directly inside Settings (`privacy.html`, `terms.html`).
- [x] **Offline-first bundled roads**: All 32,697 NI roads across all 6 counties are bundled inside `./www/js/data/counties/` so the app works immediately offline after install.
- [x] **Road Safety Speed Modal**: Automatically warns users travelling > 15 mph not to play while driving.
- [x] **Safe-Area Insets**: `viewport-fit=cover` + `env(safe-area-inset-*)` support for iPhone Dynamic Island / Notch and Android edge-to-edge screens.
