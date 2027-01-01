# PRISMHEART — Security & Compliance Audit (2026-12-29)

Scope: the actual app (HTML5 game + WebView wrapper + AdMob). Method: code
inspection of every project file, secret scan, DOM-level functional tests,
Gradle release (R8) build in CI. **This app has no server, no accounts and
no API keys** — most "backend" attack classes do not apply, and this report
says so instead of inventing protections. Nothing here makes the app
"unhackable"; client-side checks can always be bypassed on a rooted device,
which is why valuable rewards are confirmed by AdMob callbacks, not by JS.

## Findings & fixes

| # | Severity | Finding | Status / Fix |
|---|---|---|---|
| 1 | HIGH | Rewarded hints could be granted by JS alone (fake rewards) | **Fixed.** Reward only inside AdMob `onUserEarnedReward`, echoed with a one-time token the game issued; wrong/replayed tokens rejected (tested). |
| 2 | MEDIUM | WebView file-URL access broader than needed | **Fixed.** `allowFileAccessFromFileURLs=false`, `allowUniversalAccessFromFileURLs=false`, content access off, mixed content NEVER_ALLOW, Safe Browsing on. Only `file:///android_asset/` navigates. |
| 3 | MEDIUM | App backups could copy game saves to another device (`allowBackup=true`) | **Fixed.** `allowBackup="false"`; extraction rules kept. |
| 4 | MEDIUM | Release build was unobfuscated (no R8) | **Fixed.** Release: `minify + shrinkResources` on; ProGuard keeps only the `@JavascriptInterface` bridge surface. Verified by CI `assembleRelease`. |
| 5 | MEDIUM | No consent flow before ads (EEA/UK) | **Fixed.** Google UMP consent requested before `MobileAds.initialize`; "Privacy settings" entry appears in the Hint Shop when required. |
| 6 | LOW | Cleartext traffic not explicitly banned | **Fixed.** `networkSecurityConfig` cleartext=false + `usesCleartextTraffic="false"` (ads SDK uses HTTPS). |
| 7 | LOW | WebView debugging state implicit | **Fixed.** Enabled only when the build is debuggable (never in release). |
| 8 | LOW | Interstitials could annoy / misclick | **Fixed by policy.** Only on win screen, max 1 per 3 wins, preloaded; never during play. Banner never covers controls (reserved-space design). |
| 9 | INFO | Secrets scan (all sources, HTML/JS/Kotlin/XML/Gradle) | **Clean.** Only public AdMob IDs exist (App ID / ad units are public identifiers by design). No keys, tokens, passwords, private URLs. |
| 10 | INFO | Permissions | App declares **none**; AdMob/UMP merge only their own (INTERNET, ACCESS_NETWORK_STATE, AD_ID). MainActivity is the only component, exported solely as launcher. |
| 11 | INFO | Local save tampering (score/hints in localStorage) | **Accepted risk, honestly:** a determined user on their own device can edit local saves — this only affects their own game (no server, no purchases, no leaderboard). Hint *income* is gated by real ad completions; balances can't be minted by the ad path. Documented, not faked. |
| 12 | INFO | Play Integrity API | **Not implemented — needs a backend + Play Console** to verify tokens server-side. There is no server to protect; adding local-only integrity theatre would be fake security. Add it if a backend/leaderboard is ever introduced. |
| 13 | INFO | Target SDK / AAB / 64-bit / 16 KB pages | compileSdk/targetSdk **36**; CI builds `bundleRelease` (AAB). No native `.so` in the app itself (WebView + ads SDK ship Google's 64-bit/16 KB-ready libs). APK ≈17 MB, far below limits. `zipalign` is applied by AGP for release builds. Needs owner's signed build + a 16 KB device test before Play submission. |

## What the owner must still do (cannot be done from here)
1. Create & guard the release **keystore** (UPTODOWN-FIX.md §3); sign the release APK/AAB with it. CI release builds are unsigned checks.
2. Provide production **Rewarded/Interstitial Ad Unit IDs** → set in `AdConfig.kt`, flip `REWARDED_USE_TEST_ADS` / `INTERSTITIAL_USE_TEST_ADS` to false. (Banner already uses your production IDs.)
3. Publish a **privacy policy URL** and complete Play **Data Safety** (AdMob collects advertising ID etc.) + ads declaration in Play Console.
4. Test on a real device: consent form (EEA), rewarded flow end-to-end,
   interstitial spacing, 16 KB page-size device if targeting Play 2027.
5. If accounts/leaderboards are added later: server-side validation +
   Play Integrity verification on the server become mandatory.

## Verified in this pass
- `verify_project.py`: static checks pass.
- DOM tests: wallet starts 50; daily +5 once/24h; wallet hint spends 1
  (0 points); fake reward token rejected; confirmed +100 granted once;
  replay blocked; dismissed ad grants nothing; win → native interstitial hook.
- CI: debug APK + release APK (R8) + AAB build; Android Lint runs (report-only).
