# Oldverse TV Mobile — Phase 1 Technical Assessment & Architecture

**App Name:** Oldverse TV
**App ID / Bundle ID:** `in.theoldverse.tv`
**Primary Framework:** Capacitor.js `v7.4.2` (compatible with OpenJDK 17 & Android SDK 35/36)
**Shared Production Origin:** `https://oldverse-tv.vercel.app`

---

## 1. Existing Repository Audit

| Dimension | Verified State | Mobile Architecture Impact |
|---|---|---|
| **Frontend Framework** | Next.js `14.2.35` App Router, React `18.3.1`, TypeScript `5.7.2` | All 8 routes (`/`, `/home`, `/account`, `/admin`, `/auth/callback`, `/verify-email`, `/reset-password`, `/legal/[[...slug]]`) are client components; zero Server Actions; zero Next.js API routes. |
| **Backend & APIs** | Fastify `5.12.7` container behind Vercel Services `/api/v1/*` | Shared 100% by Web, Android, and iOS — zero backend duplication. |
| **Auth & Security** | Supabase Auth + `HttpOnly`, `SameSite=Lax`, `Secure` cookies + Double-Submit `X-CSRF-Token` + Strict CORS allowlist | **Critical Architectural Finding:** Pure static export (`capacitor://localhost` / `http://localhost`) would trigger cross-site cookie blocking for `SameSite=Lax` cookies unless cookie security were weakened to `SameSite=None`. |
| **Video Streaming** | `OTVVideoPlayer.tsx` (`hls.js` + `video.js` + Cloudinary MP4/HLS) with auto-fullscreen, landscape lock, and progress heartbeats | Preserved across Web, Android, and iOS; backed by `POST /api/v1/playback/progress` for cross-device Continue Watching sync. |
| **Database & Storage** | Supabase Postgres (`obpkkxvzvxhdxsibdwyb`, 22 RLS-enabled tables) + Cloudinary CDN | Zero service-role keys in client code; identical user accounts, watchlists, and watch history across Web, Android, and iOS. |
| **Local Toolchains** | Windows host, Node `v26.13.0`, OpenJDK `17.0.20.1`, Android SDK (`C:\Users\vivek\AppData\Local\Android\Sdk`), no macOS/Xcode | Android APK/AAB can be built locally with Gradle; iOS Xcode project (`mobile/ios/`) is generated and configured for macOS/Xcode compilation (IPA cannot be compiled on Windows). |

---

## 2. Chosen Architecture: Capacitor Hybrid Native Shell + PWA Direct Install

1. **Isolated Capacitor Workspace (`mobile/`):**
   - Keeps `frontend/` and Vercel deployment 100% intact with zero breaking changes.
   - `mobile/capacitor.config.ts` loads `https://oldverse-tv.vercel.app` over HTTPS (`cleartext: false`, `androidScheme: 'https'`) with full Capacitor native plugin bridge injected AND a local offline fallback shell in `mobile/www/index.html` (`errorPath: 'index.html'`).
   - Preserves `HttpOnly` + `SameSite=Lax` + `Secure` cookies and double-submit CSRF tokens without weakening a single backend security control.
2. **10 Native Capacitor Plugins Installed & Synced (Android & iOS):**
   - `@capacitor/app` (hardware back button, deep links, app lifecycle)
   - `@capacitor/splash-screen` (native obsidian `#08080A` splash)
   - `@capacitor/status-bar` (dark status bar styling)
   - `@capacitor/network` (real-time offline banner & reconnect)
   - `@capacitor/screen-orientation` (landscape fullscreen video)
   - `@capacitor/share`, `@capacitor/keyboard`, `@capacitor/filesystem`, `@capacitor/push-notifications`, `@capacitor/preferences`
3. **Zero-Impact Native Runtime Bridge (`frontend/src/components/NativeMobileBridge.tsx`):**
   - Dormant on web browsers; activates strictly when `window.Capacitor?.isNativePlatform()` is true.
   - Protects active fullscreen video sessions from accidental Android back-button exits and handles `oldversetv://` and `https://oldverse-tv.vercel.app` deep links.
4. **Direct Device Install Popup (`frontend/src/components/InstallAppPopup.tsx` + `manifest.json` + `sw.js`):**
   - Non-intrusive bottom card allowing visitors to install Oldverse TV directly onto Android, iOS, or Desktop (1-tap `beforeinstallprompt` + optional direct Android APK download + iOS "Add to Home Screen" guide). Automatically hidden inside installed PWA or native Capacitor apps.
