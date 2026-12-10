# Oldverse TV — iOS Xcode Build & App Store Distribution Guide (IPA)

**Bundle Identifier:** `in.theoldverse.tv`
**Display Name:** `Oldverse TV`
**iOS Project Path:** `mobile/ios/App/App.xcworkspace` (after `pod install`)

> **Platform Honesty Notice:** This repository was generated on Windows. The complete Xcode-compatible iOS project (`mobile/ios/`), Info.plist, Universal Links entitlements, 1024×1024 AppIcon, 2732×2732 Launch Splash, and all 10 Capacitor plugin declarations are prepared and synced, **but compiling and archiving an `.ipa` requires macOS with Xcode and CocoaPods**. No `.ipa` has been built on Windows.

---

## 1. macOS Prerequisites
- macOS with **Xcode 15/16+** installed
- **CocoaPods** (`sudo gem install cocoapods` or `brew install cocoapods`)
- Active **Apple Developer Program** membership (for physical device testing, TestFlight, and App Store Connect)

---

## 2. Step-by-Step Xcode Build Instructions (on macOS)

```bash
# 1. Install mobile dependencies & sync Capacitor
npm --prefix mobile install
npm run mobile:build

# 2. Install iOS CocoaPods native plugin dependencies
cd mobile/ios/App
pod install
cd ../../..

# 3. Open the Xcode workspace (always open .xcworkspace, not .xcodeproj)
npm run mobile:ios
```

### In Xcode:
1. Select the **App** target → **Signing & Capabilities**:
   - Set **Team** to your Apple Developer Team.
   - Verify **Bundle Identifier** is `in.theoldverse.tv`.
   - Confirm **Associated Domains** includes `applinks:oldverse-tv.vercel.app` (`mobile/ios/App/App/App.entitlements`).
   - Add **Push Notifications** capability when APNs certificates/keys are ready.
2. Select an iPhone Simulator or connected iPhone and click **Run (⌘R)** to test startup, auth, fullscreen landscape video playback, safe areas, and deep links.
3. To distribute via TestFlight / App Store:
   - Choose **Product → Destination → Any iOS Device (arm64)**.
   - Choose **Product → Archive**.
   - Click **Distribute App → App Store Connect** to upload the signed `.ipa`.

---

## 3. Universal Links & Push Notifications Setup
- **Universal Links:** Host `frontend/public/.well-known/apple-app-site-association` (Content-Type `application/json`, no `.json` extension) mapping `<TEAM_ID>.in.theoldverse.tv` to paths `["/home*", "/verify-email*", "/reset-password*"]`.
- **iOS Web Install (No App Store Required):** Visitors on iPhone/iPad Safari automatically see Oldverse TV's `InstallAppPopup` with a 2-step **Share → Add to Home Screen** guide powered by `manifest.json` and `apple-touch-icon.png` (`black-translucent` status bar + standalone fullscreen launch).
