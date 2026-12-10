# Oldverse TV — Android Build & Release Guide (APK & Google Play AAB)

**Package / Application ID:** `in.theoldverse.tv`
**Android Project Path:** `mobile/android/`
**Minimum SDK:** API 23 (Android 6.0) | **Target / Compile SDK:** API 35 (Android 15)

---

## 1. Prerequisites
- **Node.js** `>= 20`
- **JDK 17** (verified: Microsoft OpenJDK `17.0.20.1`)
- **Android Studio / Android SDK** (auto-detected by `mobile/scripts/build-android.mjs` via `ANDROID_HOME` or `%LOCALAPPDATA%\Android\Sdk`)

---

## 2. Quick Build Commands (From Repo Root)

```bash
# 1. Prepare offline shell & sync all 10 Capacitor plugins into Android & iOS
npm run mobile:build

# 2. Build Debug APK (for direct device testing / sideloading)
npm run mobile:apk:debug
# Output: mobile/android/app/build/outputs/apk/debug/app-debug.apk

# 3. Open in Android Studio (for emulator/device debugging & signing wizard)
npm run mobile:android

# 4. Build Release APK (unsigned unless keystore configured in gradle)
npm run mobile:apk:release

# 5. Build Google Play Store Android App Bundle (AAB)
npm run mobile:aab:release
# Output: mobile/android/app/build/outputs/bundle/release/app-release.aab
```

---

## 3. Release Signing for Google Play Store (AAB / Signed APK)

1. Generate an upload keystore (store securely OUTSIDE Git — never commit `.jks` or passwords):
   ```bash
   keytool -genkey -v -keystore oldverse-upload-key.jks -keyalg RSA -keysize 2048 -validity 10000 -alias oldverse-tv
   ```
2. In Android Studio (`npm run mobile:android`), choose **Build → Generate Signed App Bundle / APK**, select **Android App Bundle** (for Google Play) or **APK** (for direct website distribution), pick `oldverse-upload-key.jks`, and select the `release` build variant.
3. To enable verified **Android App Links** (`https://oldverse-tv.vercel.app` opening directly in the app without chooser prompt), host `frontend/public/.well-known/assetlinks.json` containing your Play App Signing SHA-256 certificate fingerprint for package `in.theoldverse.tv`.

---

## 4. Hosting Direct APK Download on the Website
If you place a signed release APK at:
```text
frontend/public/downloads/oldverse-tv.apk
```
the website's `InstallAppPopup` automatically detects it via `HEAD /downloads/oldverse-tv.apk` and displays a **Download Android App (APK)** button to Android visitors alongside the 1-tap PWA install!

---

## 5. Native Android Features Configured
- Adaptive launcher icons (`mipmap-mdpi` through `mipmap-xxxhdpi` + obsidian `#08080A` background) & portrait/landscape splash screens (`drawable*/splash.png`)
- Dark obsidian status bar & navigation bar (`#08080A`) + Oldverse Crimson (`#E50914`) accent
- Hardware-accelerated WebView (`android:hardwareAccelerated="true"`), HTTPS-only (`usesCleartextTraffic="false"`), `allowBackup="false"`
- Orientation & screen-size `configChanges` so rotating into fullscreen landscape video never reloads playback
- Intelligent Android Back button handler (`NativeMobileBridge.tsx`): exits fullscreen video first, steps back through modal/page history, and double-taps on `/home` to minimize cleanly
- Deep linking for both `oldversetv://` and `https://oldverse-tv.vercel.app`
