# Oldverse TV Mobile — Environment Config, QA Report & Platform Limitations

---

## 1. Environment Configuration (`mobile/`)

- **`OLDVERSE_MOBILE_URL`** *(optional, default: `https://oldverse-tv.vercel.app`)*: Target HTTPS origin loaded by the hybrid Capacitor shell (`mobile/capacitor.config.ts`). For staging previews, export `OLDVERSE_MOBILE_URL=https://staging.theoldverse.tv` before running `npm run mobile:sync`.
- **Zero Secrets in Mobile Bundle:** Neither `mobile/capacitor.config.ts` nor `frontend/` embeds `SUPABASE_SERVICE_ROLE_KEY`, `SESSION_SECRET`, `BREVO_API_KEY`, `CLOUDINARY_API_SECRET`, or `WORKER_AUTH_SECRET`. All authenticated operations run exclusively through `https://oldverse-tv.vercel.app/api/v1/*`.

---

## 2. Build & Verification Report

| Check | Platform | Result | Notes |
|---|---|---|---|
| `npm --prefix mobile install` | Shared | **PASS** | 10 Capacitor 7 plugins + Android/iOS platforms installed |
| `mobile/scripts/generate-assets.ps1` | PWA + Android + iOS | **PASS** | Generated all adaptive icons (`mdpi`–`xxxhdpi`), `1024x1024` iOS AppIcon, portrait/landscape splashes, and PWA `192`/`512`/`maskable`/`apple-touch-icon` |
| `npx cap sync` | Android + iOS | **PASS** | All 10 plugins synced cleanly to both native projects |
| `npm --prefix frontend run build` | Web / PWA | **PASS** | `10/10` routes compiled cleanly with `InstallAppPopup`, `NativeMobileBridge`, `manifest.json`, and `sw.js` |
| `npm run mobile:apk:debug` | Android (Gradle 8.11.1 + SDK 35 + JDK 21) | **PASS** | Compiled `mobile/android/app/build/outputs/apk/debug/app-debug.apk` (`5.22 MB`, 357 tasks) and staged at `frontend/public/downloads/oldverse-tv.apk` for direct Android website download |
| `npm run mobile:aab:release` | Android Play Store Bundle (Gradle) | **PASS** | Compiled `mobile/android/app/build/outputs/bundle/release/app-release.aab` (`3.66 MB`, 257 tasks; unsigned until Play Upload Keystore is configured) |
| Xcode `.ipa` Build | iOS | **NOT RUN (Windows host)** | Complete Xcode project generated in `mobile/ios/`; requires macOS + Xcode + CocoaPods to compile `.ipa` |

---

## 3. On-Device QA Test Matrix (Run on Physical Android & iPhone Before Store Submission)

- [ ] Cold startup splash screen fades smoothly into Oldverse TV shimmer skeleton & home
- [ ] Sign Up + 6-digit OTP email verification + Sign In + session persistence across app restarts
- [ ] Homepage hero carousel, Continue Watching, Trending, Top 10, Originals, Movies, Series, Music TV, My List
- [ ] Search & Oldverse Catalog filtering
- [ ] Fullscreen video playback, auto-landscape rotation, seek, quality/speed/subtitles, and progress sync back to website
- [ ] Android hardware Back button: exits fullscreen video without terminating stream, steps back cleanly, double-tap on `/home` minimizes app
- [ ] Airplane mode / network drop triggers offline banner and recovers cleanly when online
- [ ] Deep links (`oldversetv://home` and `https://oldverse-tv.vercel.app/home`) open inside the app
- [ ] Website direct install popup: 1-tap Chrome Android/Desktop install, Android APK download (when hosted), iOS Safari Add to Home Screen guide, hidden inside installed app

---

## 4. Platform-Specific Limitations & Next Steps

1. **iOS Compilation Requires macOS + Xcode:** Cannot build or sign `.ipa` on Windows. Use a Mac or GitHub Actions `macos-latest` runner with Apple signing certificates.
2. **Push Notification Credentials:** `@capacitor/push-notifications` is installed and synced, but live push delivery requires adding `google-services.json` (Firebase Cloud Messaging for Android) and APNs `.p8` key (Apple Developer for iOS) plus storing device push tokens in Supabase.
3. **Offline Video Downloads:** Intentionally omitted unless content licensing and encrypted DRM/local-playback packaging are approved; `@capacitor/filesystem` is included for future authorized downloads.
4. **App Links / Universal Links Verification Files:** After signing your production Release APK/AAB and configuring your Apple Team ID, add `frontend/public/.well-known/assetlinks.json` (Android) and `frontend/public/.well-known/apple-app-site-association` (iOS) so HTTPS links open the app without OS disambiguation prompts.
5. **App Store Review Guidelines (Apple 4.2):** When submitting a Capacitor hybrid app to the Apple App Store, ensure native capabilities (Push Notifications, native Share sheet, native offline screen, haptic/orientation controls) are active during review so Apple recognizes native value beyond a bare webpage wrapper.
