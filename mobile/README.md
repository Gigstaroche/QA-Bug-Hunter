# QA Bug Hunter Mobile Pro v2.2.0 📱

The dedicated Mobile QA Co-Pilot for **uTest** and **Digivante** Native Android & iOS App Testing.

---

## What It Is
The exact same intelligence, compliance guards, and playbook as the desktop extension, designed specifically for **installed mobile apps** (native `.apk` / app store builds):
- **Track 17 Rule 3.7 Mobile Mode**: Automatically generates steps using physical mobile action verbs (`Tap`, `Swipe`, `Type`, `Select`) starting with `1. Open the [App Name] app on Android 14`.
- **Zero Quotes Rule 3.4 Sanitizer**: Eliminates all quotation marks and backticks.
- **Title Length Guard**: Enforces `OS - Area - Description` strictly under 85 characters.
- **25+ Universal Mobile Exploit Recipes**:
  - *App Backgrounding / Process Death (30s cart drop test)*
  - *Airplane Mode / Network Loss during checkout*
  - *Device Rotation / Orientation flip modal clipping*
  - *Soft Keyboard Obscuring CTA Button*
  - *Permission Denial Crashing*
  - *Dark Mode Low Contrast*
  - *Double-Tap Rapid Race Conditions*
  - *Empty Bag Header Counter Desynchronization*
  - *Store Locator Map API Credential Failure*
  - *Currency Symbol Fallback Discrepancy*
- **Evidence & Attachment Hygiene Checklist**: Status bar clock, red bounding box, muted microphone `.mp4`, and timestamped device logcat.
- **Logcat ADB Command Generator**: 1-tap copy of timestamped logcat commands for uTest Track 40 compliance.

---

## How to Install & Use on Android

### Method 1: Install to Home Screen as a Native Mobile App (PWA)
1. Serve this folder on your computer or host on GitHub Pages:
   ```bash
   cd qa-bug-hunter-mobile
   python -m http.server 8080
   ```
2. On your Android phone connected to the same Wi-Fi, open Chrome and type your computer's IP:
   `http://192.168.x.x:8080`
3. Tap the **3 dots** menu in Chrome on your phone -> Tap **"Install App"** (or **"Add to Home Screen"**).
4. The **⚡ QA Hunter** app icon is added to your phone's app drawer and home screen. It opens full screen with zero browser bars and works 100% offline!

### Method 2: Android Split Screen / Floating Pop-Up View
On Android (Samsung OneUI, Pixel, Xiaomi MIUI):
1. Open the **Target App** you are testing.
2. Open **QA Hunter Mobile** in **Split-Screen** or **Pop-Up Window** (Floating view).
3. Tap through the app while triggering the Playbook exploits on the other half of the screen.
4. When you find a defect, tap **"⚡ Apply to Report"**, tap **"🚀 Copy Full Report"**, and paste directly into uTest!
