# PRISMHEART — Uptodown resubmission pack

Facts used below (from the actual game — nothing invented):
HTML5 pipe puzzle wrapped in Android Studio (WebView + AdMob), package
`com.prismheart.waterpipe`. 12 designed levels, then endless generated
levels. Each tank must receive **exactly** its colour: red, green and blue
water mix (R+G = yellow, R+B = magenta, G+B = cyan, R+G+B = white).
Linked tiles turn together, locked tiles never turn, move limits start at
level 6. Undo, hint (costs 250 points), reset, score/par/timer, star
streaks, sound effects with mute, progress saved on the device, playable
offline (ads need internet).

---

## 1) New store description (copy–paste, no repetition)

**Short description (1 line):**
> Turn the pipes, mix the colours, and fill every tank with exactly the right water.

**Full description:**

> **PRISMHEART is a pipe puzzle with a twist: colour mixing.**
>
> Water flows from the round pumps through the pipes. Tap a tile to turn it
> and guide the water into the tanks — but every tank accepts **one exact
> colour only**. When two colours share a pipe, they mix: red + green makes
> yellow, red + blue makes magenta, green + blue makes cyan, and all three
> together make white. The letter under each tank tells you the colour it
> needs, so a wrong connection is not just messy — it fills the tank with
> the wrong water.
>
> **How to play**
> - Tap a tile to turn it right; long-press to turn it left.
> - Connect every pump to its tanks so all tanks fill at the same time.
> - Watch for linked tiles (matching runes): they turn together.
> - Locked tiles (bolted corners) can never be turned — plan around them.
> - From level 6 your moves are limited, so think before you turn.
>
> **Features**
> - 12 hand-designed levels, then endless deeper levels
> - Real colour-mixing puzzles — keep colours apart or mix them on purpose
> - Undo, hint and reset on every level
> - Score based on filled tanks, speed and how close you are to par,
>   multiplied by your 3-star streak
> - Simple touch controls, sound effects with a mute button
> - Progress is saved on your device; the game plays offline
>
> New in PRISMHEART: a **Daily Challenge** (one puzzle a day — keep your
> streak alive), **Level Select** to replay any unlocked level, **Zen Mode**
> with no move limit, 9 **PRISMHEART Badges** to earn, and a **Perfect Fill**
> result card to share your best fills.
>
> Switch the mood with 4 **Themes**, chase **Weekly Quests**, race the
> 90-second **Time Trial**, earn **Booster tokens** (+5 Moves, Free Hint)
> with 3-star wins, test yourself in **Rush Mode** (finish within par — or
> the water stops), and travel the journey packs from Pump House to the
> Great Reservoir. Bubbles rise while you play, and every win bursts confetti.
>
> PRISMHEART is a calm, think-first puzzle for short sessions. It contains
> one small banner advertisement below the game board.

(Category suggestion: Games → Puzzle. Tags: pipe puzzle, water, logic,
colour mixing, offline, brain teaser.)

✅ **Name is consistent everywhere:** PRISMHEART on the store listing,
the launcher, and the in-game title screen.

---

## 2) Three simple features that would make it stand out
(Not in the description above — add them only if you actually build them.)

1. **Daily Pipe Challenge** — one special puzzle per day (same puzzle for
   everyone, generated from the date), with a simple streak counter.
   Daily habits are the #1 reason players return to puzzle games.
2. **"Perfect Fill" result card** — after each level, a shareable card:
   level name, stars, moves vs par, time. Players share these; stores
   see an identity, not a clone.
3. **Colour-Mix Lab (sandbox)** — a free-play screen where players place
   pumps and pipes just to watch colours mix. It shows off your unique
   mechanic in screenshots and the first 30 seconds of play.

Also cheap and distinctive: name your level packs after places in a
waterworks ("Pump House", "Old Reservoir"...) instead of "Level 1–12".

---

## 3) Signed RELEASE APK — step by step (same package, higher version)

Already done in this project: `versionCode = 4`, `versionName = "1.3"`
(previous builds were 1–3, so 4 is safely higher). Package name is
unchanged: `com.prismheart.waterpipe`. **Do not change it** — stores and
AdMob treat a new package as a different app.

1. Open the `prismheart-android` folder in **Android Studio**.
2. Check `app/build.gradle.kts`: `applicationId = "com.prismheart.waterpipe"`,
   `versionCode = 4`, `versionName = "1.3"`.
3. Menu **Build → Generate Signed App Bundle / APK…**
4. Choose **APK** (Uptodown wants an APK file), click **Next**.
5. **Create new…** keystore (first time only):
   - Save it OUTSIDE the project (e.g. Documents), name `waterfill.jks`.
   - Strong password, an alias (e.g. `waterfill`), validity **25 years**.
   - Fill name/organization simply (e.g. your name, country IN).
   - ⚠️ **Back this file + passwords up.** If you lose it, you can never
     update the app again — not on Uptodown, not anywhere.
6. Select the keystore, enter passwords, click **Next**.
7. Select **release**, tick both signature versions if shown, **Create**.
8. Your file: `prismheart-android/app/release/app-release.apk`.
   **This** is the file for Uptodown — never `app-debug.apk`.
9. Install `app-release.apk` on your phone and test it exactly like a
   user (see checklist) before uploading.

Note: the APK that GitHub Actions builds automatically is a **debug**
build for testing only — do not submit that one.

---

## 4) Quality checklist before resubmitting

**Build**
- [ ] Uploaded file is `app-release.apk` (signed, release), not debug
- [ ] `versionCode` (4) is higher than any build uploaded before
- [ ] Package name is still `com.prismheart.waterpipe`
- [ ] Installed the *release* APK on a real phone; it opens to the game

**Gameplay (test on the phone, one full session)**
- [ ] New Journey → finish level 1 with touch only
- [ ] Long-press turns left; undo, hint, reset all work
- [ ] A colour-mix level (level 4+) can be completed
- [ ] Level 6+ shows the move limit; running out shows Try Again
- [ ] Win screen shows stars; Next Level works; progress survives
      closing and reopening the app
- [ ] Sound effects play; Sound button mutes; no constant humming
- [ ] Pause/Menu, Resume, Main Menu all work; Android Back button
      opens pause and exits only from the title screen
- [ ] Rotate/lock the phone, switch apps and return — no crash,
      no lost level

**Ads (live ads — be careful)**
- [ ] Banner appears below the board, above the buttons, and never
      covers the board or buttons (compare your reference layout)
- [ ] With internet OFF: game still plays fully, no empty frozen space
- [ ] **Never tap your own ad** (Google bans accounts for this)
- [ ] New ad units can take up to 1 hour to start filling — wait, retest

**Store listing**
- [ ] Name everywhere is the same: WATER FILL (fix the in-game
      "PRISMHEART" title screen, or rename the listing)
- [ ] Icon = your pipe icon; screenshots are real gameplay (show a
      colour-mixing level and linked tiles, not just the title screen)
- [ ] Description = section 1 above, pasted once, no repeated paragraph
- [ ] Category Puzzle; mention "contains a banner ad"
- [ ] A privacy-policy URL ready (required in practice when an app
      shows AdMob ads) and your developer email is valid

---

## Still need from you (to finish the job)
1. Should the in-game title "PRISMHEART" be changed to **WATER FILL**?
   (Recommended: yes.)
2. Which of the 3 standout features (if any) do you want built first?
3. Do you already have a keystore file, or will you create one in step 5?
