# Qawa'id — Native iOS Deployment Guide

Qawa'id is packaged as a native iOS application using **Capacitor 7** with **Swift Package Manager (SPM)**—no CocoaPods installation is required.

- **Bundle Identifier:** `com.qawaid.qurangrammar`
- **Display Name:** `Qawa'id`
- **Minimum iOS Target:** iOS 14.0+ (`arm64`)
- **Native Plugins:** `@capacitor/status-bar`, `@capacitor/splash-screen`, `@capacitor/haptics`, `@capacitor/keyboard`
- **Xcode Project:** `ios/App/App.xcodeproj`

---

## 1. Prerequisites

- **macOS** with **Xcode 16+** installed from the Mac App Store (verified on Xcode 16.3 / Swift 6.1)
- **Node.js 22+** and `npm install` completed in the project root
- **Apple ID** (free Apple ID works for personal iPhone USB builds; paid Apple Developer Program membership is required for TestFlight / App Store distribution)

---

## 2. Build & Sync Web Assets to iOS

Whenever you update React/TypeScript/CSS code, rebuild the web bundle and sync it into the native Xcode project:

```bash
npm run ios:sync
```

This runs `npm run build` (`tsc --noEmit && vite build`), copies `dist/` into `ios/App/App/public/`, regenerates `ios/App/App/capacitor.config.json`, and updates `ios/App/CapApp-SPM/Package.swift`.

---

## 3. Open in Xcode & Configure Signing

Open the native project in Xcode:

```bash
npm run ios:open
```

*(Equivalent to `open ios/App/App.xcodeproj`.)*

1. On first open, wait ~10–20 seconds while Xcode automatically resolves the **Swift Package Manager** dependency (`capacitor-swift-pm` v7.6.11 and the 4 local Capacitor plugins).
2. In the left **Project Navigator**, select the top **App** project icon, then select the **App** target under **TARGETS**.
3. Open the **Signing & Capabilities** tab:
   - Check **Automatically manage signing**.
   - Select your **Team** (add your Apple ID under **Xcode → Settings → Accounts** if none appears).
   - Confirm **Bundle Identifier** is `com.qawaid.qurangrammar` (if using a personal free Apple ID and the ID is taken, append a suffix such as `com.qawaid.qurangrammar.dev`).

---

## 4. Run on a Physical iPhone via USB

1. Connect your iPhone to your Mac via USB (or pair over Wi-Fi in **Window → Devices and Simulators**).
2. On iPhone, enable **Developer Mode** (iOS 16+): **Settings → Privacy & Security → Developer Mode → On** (reboot when prompted).
3. In Xcode's top toolbar device picker, select your connected iPhone.
4. Press **⌘R** (or click the **Run ▶** button).
5. If using a free personal Apple ID on first launch, trust the developer certificate on iPhone: **Settings → General → VPN & Device Management → [Your Apple ID] → Trust**.

You can also build, sync, and launch from the terminal once signing is configured:

```bash
npm run ios:run
```

---

## 5. Archive & Ship to TestFlight / App Store

1. Ensure the latest web bundle is synced:
   ```bash
   npm run ios:sync
   ```
2. In Xcode, open the **App** target → **General → Identity**:
   - Bump **Version** (`MARKETING_VERSION`, e.g., `1.0.0`) and **Build** (`CURRENT_PROJECT_VERSION`, e.g., `2`).
3. In Xcode's top toolbar device picker, select **Any iOS Device (arm64)**.
4. Select **Product → Archive** from the menu bar.
5. Once archiving completes, the **Organizer** window opens automatically:
   - Click **Distribute App** → **App Store Connect** → **Upload** → follow prompts.
6. In **App Store Connect → TestFlight**, wait ~5–15 minutes for build processing.
   - `ITSAppUsesNonExemptEncryption` is already set to `false` in `ios/App/App/Info.plist`, so export-compliance prompts are skipped automatically.
7. Add internal or external testers in TestFlight, or submit the processed build for **App Store Review**.

---

## 6. Native iOS Notes & Troubleshooting

- **Safe Areas & Dynamic Island:** `capacitor.config.ts` sets `ios.contentInset = 'never'` and `StatusBar.overlaysWebView = true` so CSS `env(safe-area-inset-*)` manages Dynamic Island and Home Indicator spacing cleanly across all iPhone models.
- **Scroll Behavior:** `ios.scrollEnabled = false` disables outer `WKWebView` rubber-banding while inner scroll containers scroll natively.
- **Audio Streaming:** HTTPS audio streams (e.g., Alislam / Quran recitation MP3s) work out of the box under Apple's default App Transport Security (ATS) with no insecure exceptions.
- **SPM Reset (if Xcode ever caches stale packages):** In Xcode, choose **File → Packages → Reset Package Caches**, then **File → Packages → Resolve Package Versions**.
