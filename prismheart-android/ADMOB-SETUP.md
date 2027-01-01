# AdMob setup — from test ads to your real ads

Right now the app shows **Google test ads only**. Nothing earns money and
nothing can get your account in trouble. Follow these steps when you're ready.

## The two kinds of IDs (don't mix them up)

| ID | Looks like | Where it goes |
|---|---|---|
| **App ID** | `ca-app-pub-XXXX~YYYY` (tilde `~`) | `app/build.gradle.kts` → `val admobAppId` |
| **Banner Ad Unit ID** | `ca-app-pub-XXXX/YYYY` (slash `/`) | `AdConfig.kt` → `BANNER_PRODUCTION_AD_UNIT_ID` |

Active test values (already configured, do not edit the digits):
- App ID (test): `ca-app-pub-3940256099942544~3347511713`
- Banner unit (test): `ca-app-pub-3940256099942544/9214589741`

## Going live — 4 edits, nothing else

1. **Create your ids** in the [AdMob console](https://apps.admob.com):
   Apps → Add app (Android) → copy the **App ID**; then Ad units → Add ad unit
   → Banner → copy the **Ad Unit ID**.
2. `app/build.gradle.kts`: replace
   `val admobAppId = "ca-app-pub-3940256099942544~3347511713"` with your App ID.
3. `AdConfig.kt`: set `BANNER_PRODUCTION_AD_UNIT_ID` to your banner Ad Unit ID.
4. `AdConfig.kt`: set `TEST_MODE = false`.

Rebuild (`./gradlew bundleRelease`) and upload. That's it — the banner position,
 sizing and lifecycle don't change.

## Rewarded + Interstitial (currently TEST ads)

Test units in use (official Google test IDs):
- Rewarded: `ca-app-pub-3940256099942544/5224354917`
- Interstitial: `ca-app-pub-3940256099942544/1033173712`

When the owner provides the real units: put them in
`REWARDED_PRODUCTION_AD_UNIT_ID` / `INTERSTITIAL_PRODUCTION_AD_UNIT_ID`
in `AdConfig.kt` and set `REWARDED_USE_TEST_ADS` /
`INTERSTITIAL_USE_TEST_ADS` to `false`. Interstitials show only between
levels (win screen), at most 1 per 3 wins — change
`INTERSTITIAL_EVERY_N_WINS`. Consent (UMP) runs before ads start;
"Privacy settings" appears in the Hint Shop when Google requires it.

## Everyday ad controls (all in `AdConfig.kt`)

- **Turn ads off completely:** `ADS_ENABLED = false` (game goes fullscreen).
- **Back to test ads:** `TEST_MODE = true` (remember: also put the *test* App
  ID back if you changed it — an app must not mix a live App ID with test units
  during development testing of clicks).
- **Move the banner:** `BANNER_POSITION` = `ABOVE_GAME_CONTROLS` (your
  reference image, default) / `TOP_OF_SCREEN` / `BOTTOM_OF_SCREEN`.
- **Width/margins:** `BANNER_HORIZONTAL_MARGIN_DP`. Height is chosen by
  anchored adaptive sizing per device (`BANNER_USE_ADAPTIVE_SIZE`).
- **Auto-load at start:** `BANNER_AUTO_LOAD`. Failure retries:
  `BANNER_MAX_RETRY_ATTEMPTS` / `BANNER_RETRY_DELAY_MS` (quiet background
  retries; gameplay is never interrupted).

## Before publishing on Google Play (checklist)

- [ ] `applicationId` in `app/build.gradle.kts` changed from
      `com.prismheart.waterpipe` to your own package name (also rename the
      `com.prismheart.waterpipe` source folder/package statements to match,
      or use Android Studio → Refactor → Rename on the package).
- [ ] App name (`res/values/strings.xml` → `app_name`) and launcher icon
      (`res/drawable/ic_launcher_*`, `res/mipmap-anydpi-v26/`) replaced with yours.
- [ ] Live App ID + Ad Unit ID set, `TEST_MODE = false`.
- [ ] Signed AAB built with **your** keystore; `versionCode` bumped per upload.
- [ ] Add a privacy/consent flow if you serve users in the EEA/UK (Google's
      UMP SDK — the official BannerExample in
      `googleads-mobile-android-examples` shows the pattern) and link your
      privacy policy URL in Play Console.
- [ ] Never click your own live ads; use test ads or registered test devices
      while developing.
