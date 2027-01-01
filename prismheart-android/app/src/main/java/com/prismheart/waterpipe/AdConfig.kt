package com.prismheart.waterpipe

/**
 * ============================================================================
 *  AdConfig — every AdMob setting in ONE place.
 *  You never need to dig through Android code to manage your ads.
 *  Full step-by-step help: see ADMOB-SETUP.md in the project root.
 * ============================================================================
 */
object AdConfig {

    /** Master switch. false = no banner is created and the game gets 100%
     *  of the screen (the reserved ad space is handed back to the game). */
    const val ADS_ENABLED: Boolean = true

    /**
     * true  = show Google TEST ads  (safe: never earns money, never gets
     *         your AdMob account flagged for clicking your own live ads).
     * false = show LIVE ads using the PRODUCTION ids below.
     *
     * To go live: set this to false AND fill in the two PRODUCTION ids AND
     * replace the App ID in app/build.gradle.kts (val admobAppId).
     */
    const val TEST_MODE: Boolean = false

    /** Official Google TEST banner id — anchored adaptive.
     *  ⚠ Required test id, used verbatim. */
    const val BANNER_TEST_AD_UNIT_ID: String = "ca-app-pub-3940256099942544/9214589741"

    /** TODO: your real banner Ad Unit ID (AdMob console → Ad units). */
    const val BANNER_PRODUCTION_AD_UNIT_ID: String = "ca-app-pub-3628089782437313/9171931244"

    /** Load the banner automatically when the game starts. */
    const val BANNER_AUTO_LOAD: Boolean = true

    /**
     * Where the banner sits. Default matches your reference image exactly:
     *
     *  ABOVE_GAME_CONTROLS  Banner directly below the puzzle board, above the
     *                       game's tip line ("The pipes go deeper…") and the
     *                       LEFT/RIGHT/UNDO/HINT/RESET · SOUND/MENU buttons.
     *                       The game board automatically shrinks to make room
     *                       — the banner never covers the board, HUD or buttons.
     *  TOP_OF_SCREEN        Your own reserved strip at the very top.
     *  BOTTOM_OF_SCREEN     Your own reserved strip at the very bottom.
     */
    enum class BannerPosition { ABOVE_GAME_CONTROLS, TOP_OF_SCREEN, BOTTOM_OF_SCREEN }
    val BANNER_POSITION: BannerPosition = BannerPosition.ABOVE_GAME_CONTROLS

    /** Side margins of the banner, like the small margins in your image. */
    const val BANNER_HORIZONTAL_MARGIN_DP: Int = 12

    /** Banner width mode: anchored adaptive fills the width between margins
     *  and AdMob picks the best height for this phone (that's why the height
     *  is not fixed here — adaptive sizing decides it per device). */
    const val BANNER_USE_ADAPTIVE_SIZE: Boolean = true

    /** If a banner fails to load (e.g. no internet), retry quietly in the
     *  background — never during gameplay interaction, never in a tight loop. */
    const val BANNER_MAX_RETRY_ATTEMPTS: Int = 3
    const val BANNER_RETRY_DELAY_MS: Long = 60_000L

    // ------------------------------------------------------------------
    // Rewarded + Interstitial. TEST ids are active now (official Google
    // test units). The owner will provide production units later; put
    // them in the *_PRODUCTION_* constants and set the *_USE_TEST flag
    // to false. Never tap your own live ads.
    // ------------------------------------------------------------------
    const val REWARDED_USE_TEST_ADS: Boolean = false
    const val REWARDED_TEST_AD_UNIT_ID: String = "ca-app-pub-3940256099942544/5224354917"
    const val REWARDED_PRODUCTION_AD_UNIT_ID: String = "ca-app-pub-3628089782437313/2444974434" // owner-provided
    const val INTERSTITIAL_ENABLED: Boolean = false // no production unit yet; do not run test ads in production
    const val INTERSTITIAL_USE_TEST_ADS: Boolean = true
    const val INTERSTITIAL_TEST_AD_UNIT_ID: String = "ca-app-pub-3940256099942544/1033173712"
    const val INTERSTITIAL_PRODUCTION_AD_UNIT_ID: String = "ca-app-pub-XXXXXXXXXXXXXXXX/XXXXXXXXXX" // TODO owner

    /** Interstitials: at most one per this many level wins, and only on
     *  the win screen — never during gameplay. */
    const val INTERSTITIAL_EVERY_N_WINS: Int = 3

    /** Hint packs a rewarded ad can grant (validated natively AND in JS). */
    val HINT_PACKS: IntArray = intArrayOf(50, 100, 150)

    val activeRewardedAdUnitId: String
        get() = if (REWARDED_USE_TEST_ADS) REWARDED_TEST_AD_UNIT_ID else REWARDED_PRODUCTION_AD_UNIT_ID
    val activeInterstitialAdUnitId: String
        get() = if (INTERSTITIAL_USE_TEST_ADS) INTERSTITIAL_TEST_AD_UNIT_ID else INTERSTITIAL_PRODUCTION_AD_UNIT_ID

    /** The Ad Unit ID that will actually be used right now. */
    val activeBannerAdUnitId: String
        get() = if (TEST_MODE) BANNER_TEST_AD_UNIT_ID else BANNER_PRODUCTION_AD_UNIT_ID
}
