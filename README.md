# NI Roads — Northern Ireland Road Explorer

An installable Progressive Web App (PWA) built around travelling every road in Northern Ireland with a live **Fog of War** map.

## Features

- **Fog of War Map**: Northern Ireland starts covered in a matte grey fog layer. As you drive (or run a Demo Drive), the fog peels back smoothly around your path.
- **Red Travelled Roads**: Completed roads glow crisp red above the fog (customisable highlight colour in Settings).
- **Visual & Audible Completion**: Ripple pulse + spark burst, toast banner, haptic vibration, and a synthesised Web Audio chime when a road completes.
- **Working Compass**: Live compass widget driven by `DeviceOrientationEvent` (with iOS permission flow) and automatic GPS / Demo Drive bearing fallback.
- **Live Weather Overlay**: Fetches real-time weather for your location via Open-Meteo (no API key needed) and renders subtle rain, drizzle, heavy rain, lightning flashes, snow, or mist directly over the map. Includes preview modes in Settings or by tapping the weather pill.
- **Upside-Down Battery Saver**: Flips to a pure `#000000` OLED blackout screen with a burn-in-safe dim clock when your phone is turned upside down (also accessible via the moon button).
- **Menu, Achievements & Stats**:
  - Total roads travelled & remaining with a circular progress ring
  - Six Counties breakdown (Antrim, Armagh, Down, Fermanagh, Londonderry, Tyrone)
  - 17 achievements, 12 hidden Northern Ireland landmarks, XP & Driver Ranks, daily streak & Daily Road Challenge
  - Settings for audio chime, haptics, fog opacity, reveal radius, highlight colour, units (`km`/`mi`), weather preview, and JSON backup/restore
- **Demo Drive Simulator**: Test routes right from your browser (`Belfast City Loop`, `Causeway Coastal Tour`, `M1 Westbound Run`, `Mourne Mountains Run`, `Lough Erne Escape`) or tap any road on the map.

## Install as an App on Your Phone

Once deployed to GitHub Pages (HTTPS is required for GPS, Compass & PWA install):

- **iPhone (Safari)**: Open the URL → tap **Share** → **Add to Home Screen**.
- **Android (Chrome)**: Open the URL → tap **Install app** (or menu → **Add to Home screen**).

## Deploy to GitHub Pages

1. Push this repository to GitHub on the `main` branch.
2. In your GitHub repo, go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
3. The included `.github/workflows/deploy.yml` publishes your app automatically to `https://<username>.github.io/<repo-name>/`.

## Optional: Wrap as a Native App Store / Play Store App (Capacitor)

```bash
npm init -y
npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios
npx cap init "NI Roads" "com.example.niroads" --web-dir .
npx cap add android
npx cap add ios
npx cap sync
```

Open `android/` in Android Studio or `ios/` in Xcode to build signed APK/AAB/IPA packages.

## Run Locally

```bash
python3 -m http.server 8080
```
Then open `http://localhost:8080`.
