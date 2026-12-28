# PRISMHEART — Android (WebView + native AdMob)

Your existing HTML game (**PRISMHEART — Restore the Waterworks**), converted to a
native Android app **without changing the game**. The game file is bundled
byte-for-byte as uploaded (SHA-256 `1bf300f587e1…`, check with
`python3 verify_project.py`) in `app/src/main/assets/game/index.html` and runs
in a WebView. Ads are the **real Google Mobile Ads SDK** (`play-services-ads`),
a native `AdView` — never an HTML/fake ad.

## Banner placement — matched to your reference image

Your image shows, top → bottom: **HUD → puzzle board → ADS → tip line
("The pipes go deeper…") → LEFT/RIGHT/UNDO/HINT/RESET → SOUND/MENU**.
So the banner is *below the board, above the game's bottom control bar* —
not at the very bottom of the screen.

How it's done without touching game code (`BannerAdController.kt`):
1. An invisible spacer `<div>` (exactly the banner's height) is injected as the
   first child of the game's `#bar`. The game's own `layout()` measures
   `#bar`, so the board automatically shrinks/re-centres — **the banner can
   never cover the board, HUD or buttons**.
2. The native `AdView` is anchored so it sits exactly in that reserved gap
   (a `ResizeObserver` + the `PrismHeartNative` JS bridge keep its bottom
   margin equal to the real bar height on every phone).
3. If no ad loads (offline, no fill), the spacer is removed and the game
   instantly gets the full screen back. Gameplay is never paused or blocked.

This was exercised against your real game in a DOM simulation (game boots,
spacer lands above the tip line/buttons, bridge reports the right height,
removal restores the layout).

## What's inside

| File | Purpose |
|---|---|
| `app/src/main/java/com/prismheart/waterpipe/AdConfig.kt` | **All ad settings in one place** (test/production, on/off, position, margins…) |
| `…/BannerAdController.kt` | Native AdMob banner: `MobileAds.initialize()`, anchored adaptive `AdView`, lifecycle, retries |
| `…/MainActivity.kt` | WebView (offline local game, DOM storage for saves, WebAudio), immersive fullscreen, Android Back → game's Escape/pause |
| `app/src/main/AndroidManifest.xml` | AdMob App ID meta-data, portrait, no app permissions (SDK merges its own) |
| `app/build.gradle.kts` | App ID / package / versions + the AdMob **App ID** value |
| `app/src/main/assets/game/index.html` | **Your game** — identical to your upload except ONE owner-requested change (28 Dec 2026): the background sawtooth drone ("helicopter" hum) in `initAudio()` was removed; all gameplay and short sound effects unchanged |
| `verify_project.py` | Static checks (game checksum, exact IDs, SDK wiring, XML, JS syntax) |

Currently configured ads (safe for development):
- App ID (test): `ca-app-pub-3940256099942544~3347511713`
- Banner unit (test, anchored adaptive): **`ca-app-pub-3940256099942544/9214589741`** — exactly as specified
- `TEST_MODE = true`, banner auto-loads at start, visible only after a real ad loads.

## Build it (APK / AAB)

**Android Studio (easiest):** Open this `prismheart-android` folder → let Gradle
sync → ▶ Run for a test build. For distributables: **Build → Generate Signed
App Bundle / APK** → choose *Android App Bundle* (`.aab`, for Play) or *APK*.

**Command line** (JDK 17 + Android SDK 35 installed):
```bash
./gradlew assembleDebug      # debug APK  → app/build/outputs/apk/debug/
./gradlew assembleRelease    # release APK (sign it before distributing)
./gradlew bundleRelease      # release AAB → app/build/outputs/bundle/release/
```
Before a public release: change `applicationId` in `app/build.gradle.kts`
(TODO-marked), set your real ids per **ADMOB-SETUP.md**, create your own
keystore in the signing wizard, and bump `versionCode` each upload.

Confirm ads on a device/emulator: accept the test banner visually, or watch
Logcat tag `PrismHeartAds` → "Test banner loaded", and
`MobileAds.initialize` … "Google Mobile Ads SDK initialized".

## Honest status — what was and was NOT verified

✅ **Verified:** game preserved byte-for-byte; exact test IDs; all XML parses;
game JS parses (`node --check`); placement logic executed against your actual
game in a jsdom simulation (11/11 checks) — run `python3 verify_project.py`.
SDK wiring cross-checked against Google's official
`googleads-mobile-android-examples` (Gradle wrapper source, Apache-2.0).

✅ **Real APK built:** this sandbox cannot reach Google, so the project is
compiled by GitHub Actions (`.github/workflows/build-prismheart-apk.yml`,
JDK 17 + Android SDK 35 + Google Maven). Successful run:
**https://github.com/ahmedjahir2956-dev/awesome-gamedev-agent-skills/actions/runs/52250593257**
— download `prismheart-debug-apk` from that page's Artifacts section and
install it on any Android 10+ phone. Every push to `prismheart-android/**`
rebuilds it automatically. (Three real build bugs were found and fixed this
way: AGP 9's built-in Kotlin, Kotlin 2.4 metadata in ads 25.6.0, and four
`AdListener` overrides.)

❌ **Still NOT verified on a physical device:** the compiled APK has never
been *run* here — no emulator/device exists in this environment. The debug
APK + Google's test ad unit will show the test banner on your phone; check
Logcat tag `PrismHeartAds` → "Test banner loaded" and confirm visually that
the banner sits below the board, above the tip line/buttons, exactly like
your reference image. Report anything off and it can be tuned in `AdConfig.kt`.

Details on the ads setup and going live: **ADMOB-SETUP.md**.
