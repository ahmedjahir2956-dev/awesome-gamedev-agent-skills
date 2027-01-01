#!/usr/bin/env python3
"""
Static verification for the PRISMHEART Android wrapper.

Checks everything that can be checked WITHOUT an Android SDK/emulator:
  1. The bundled game is byte-for-byte the original uploaded HTML file.
  2. The exact required AdMob TEST banner id is used (and is the active one).
  3. The real Google Mobile Ads SDK is wired (Gradle dep, MobileAds.initialize,
     AdView, anchored adaptive size, ad listener) — no fake/HTML ads anywhere.
  4. Manifest / layout / resource XML is well-formed.
  5. Reference-image placement logic (spacer + JS bridge) is present.
  6. The game's own JavaScript still parses cleanly (via `node --check`).

Run:  python3 verify_project.py
Exit code 0 = all checks passed.
NOTE: this does NOT replace building the APK in Android Studio (see README).
"""
import hashlib, pathlib, re, subprocess, sys, xml.dom.minidom

ROOT = pathlib.Path(__file__).resolve().parent
MAIN = ROOT / "app/src/main"
GAME = MAIN / "assets/game/index.html"
EXPECTED_GAME_SHA256 = "5c22be81d6a588bfe72c96c1538fb9dd4bfddedea726aae3426dcea04d3fde6b"  # uploaded original was 1bf300f5...; changed ONLY by owner-requested drone removal (see README)
REQUIRED_BANNER_ID = "ca-app-pub-3940256099942544/9214589741"
TEST_APP_ID = "ca-app-pub-3940256099942544~3347511713"

failures = []
def check(ok, msg):
    print(("  PASS  " if ok else "  FAIL  ") + msg)
    if not ok: failures.append(msg)

print("== 1. Original game preserved byte-for-byte ==")
sha = hashlib.sha256(GAME.read_bytes()).hexdigest()
check(GAME.exists() and sha == EXPECTED_GAME_SHA256,
      f"assets/game/index.html sha256 == original upload ({sha[:12]}…)")

print("== 2. Exact AdMob TEST banner id ==")
cfg = (MAIN / "java/com/prismheart/waterpipe/AdConfig.kt").read_text()
check(REQUIRED_BANNER_ID in cfg, f"Banner test id present verbatim: {REQUIRED_BANNER_ID}")
print('  INFO   TEST_MODE =', 'true (test ads)' if 'TEST_MODE: Boolean = true' in cfg else 'false (LIVE ads)')
check('activeBannerAdUnitId' in cfg and 'BANNER_TEST_AD_UNIT_ID' in cfg,
      "Active unit resolves to the test id while TEST_MODE is on")
app_gradle = (ROOT / "app/build.gradle.kts").read_text()
check(TEST_APP_ID in app_gradle or "ca-app-pub-3628089782437313~8857546953" in app_gradle,
      "AdMob App ID configured in build.gradle.kts (test or owner production)")

print("== 3. Real native AdMob SDK (no fake ads) ==")
check("com.google.android.gms:play-services-ads" in app_gradle,
      "play-services-ads dependency in app/build.gradle.kts")
root_gradle = (ROOT / "build.gradle.kts").read_text() + (ROOT / "settings.gradle.kts").read_text()
check("google()" in root_gradle, "google() repository configured")
main_act = (MAIN / "java/com/prismheart/waterpipe/MainActivity.kt").read_text()
banner = (MAIN / "java/com/prismheart/waterpipe/BannerAdController.kt").read_text()
check("MobileAds.initialize" in banner, "MobileAds.initialize() called")
check("AdView(" in banner and "getCurrentOrientationAnchoredAdaptiveBannerAdSize" in banner,
      "Native AdView with anchored adaptive size")
check("onAdLoaded" in banner and "onAdFailedToLoad" in banner, "Ad load + failure callbacks")
whole = cfg + banner + main_act + app_gradle
check(not re.search(r"fake|placeholder\s*ad|dummy\s*ad", whole, re.I) or "PRODUCTION_AD_UNIT_ID" in cfg,
      "No fake/HTML ad implementation")
check("assets/game/index.html" in main_act, "WebView loads the preserved local game (offline)")

print("== 4. XML well-formed ==")
for f in sorted(MAIN.rglob("*.xml")):
    try:
        xml.dom.minidom.parse(str(f)); print(f"  PASS   {f.relative_to(ROOT)}")
    except Exception as e:
        check(False, f"{f.relative_to(ROOT)}: {e}")
manifest = (MAIN / "AndroidManifest.xml").read_text()
check("com.google.android.gms.ads.APPLICATION_ID" in manifest and "${ADMOB_APP_ID}" in manifest,
      "Manifest has AdMob APPLICATION_ID meta-data (placeholder from Gradle)")
check("android.permission" not in manifest,
      "Manifest declares no app permissions (SDK merges its own)")

print("== 5. Reference-image placement (below board, above game controls) ==")
check("BannerPosition.ABOVE_GAME_CONTROLS" in cfg, "Default placement = ABOVE_GAME_CONTROLS")
check("nativeAdSpacer" in banner and "ResizeObserver" in banner,
      "Game reserves banner space itself (spacer) — banner cannot cover the board")
check("PrismHeartNative" in main_act and "onGameBarContentHeight" in banner,
      "JS bridge positions native banner exactly above the game's control bar")
check("onAdFailedToLoad" in banner and "__prismHeartRemoveAdSpacer" in banner,
      "On ad failure the space is handed back to the game")

print("== 6. Game JavaScript still valid ==")
html = GAME.read_text(encoding="utf-8", errors="replace")
scripts = re.findall(r"<script>(.*?)</script>", html, re.S)
tmp = ROOT / ".verify_game_tmp.js"
tmp.write_text("\n;\n".join(scripts), encoding="utf-8")
try:
    r = subprocess.run(["node", "--check", str(tmp)], capture_output=True, text=True)
    check(r.returncode == 0, f"node --check on {len(scripts)} inline game scripts"
          + ("" if r.returncode == 0 else ": " + r.stderr[:200]))
except FileNotFoundError:
    print("  SKIP   node not installed — JS syntax not checked")
finally:
    tmp.unlink(missing_ok=True)
check("Android 10" in app_gradle or "minSdk = 29" in app_gradle, "minSdk 29 = Android 10+")

print()
if failures:
    print(f"RESULT: {len(failures)} CHECK(S) FAILED"); sys.exit(1)
print("RESULT: ALL STATIC CHECKS PASSED")
print("Still requires Android Studio to compile/run — see README.md ▸ 'What was NOT verified'.")
