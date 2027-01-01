package com.prismheart.waterpipe

import android.app.Activity
import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.Handler
import android.os.Looper
import android.util.Log
import android.view.Gravity
import android.view.View
import android.webkit.WebView
import android.widget.FrameLayout
import com.google.android.gms.ads.AdListener
import com.google.android.gms.ads.AdRequest
import com.google.android.gms.ads.AdSize
import com.google.android.gms.ads.AdView
import com.google.android.gms.ads.LoadAdError
import com.google.android.gms.ads.MobileAds
import kotlin.math.roundToInt

/**
 * BannerAdController — native Google AdMob anchored adaptive banner.
 *
 * HOW THE REFERENCE-IMAGE PLACEMENT WORKS (BannerPosition.ABOVE_GAME_CONTROLS):
 *   Your reference image shows:  [HUD] [puzzle board] [ADS] [tip line]
 *   [LEFT/RIGHT/UNDO/HINT/RESET] [SOUND/MENU]   — the banner is *below the
 *   board but above the game's own bottom control bar (#bar in the HTML)*.
 *
 *   A native AdView cannot live inside the WebView, so instead:
 *   1. We insert ONE invisible spacer <div> as the first child of the game's
 *      #bar (pure CSS, no game code/logic/art is touched). The game's own
 *      layout() measures #bar.offsetHeight, sees it grew by exactly the
 *      banner height, and automatically shrinks/re-centres the board.
 *   2. The native AdView is anchored to the bottom of the screen with a
 *      bottom margin equal to "#bar height − banner height", reported live
 *      by a ResizeObserver through the PrismHeartNative JS bridge — so the
 *      banner always sits exactly in that reserved gap: below the board,
 *      above the tip line and buttons, just like your image.
 *   3. If an ad fails to load (e.g. offline), the spacer is removed and the
 *      game instantly reclaims the full screen. Gameplay is never blocked,
 *      never paused and never covered by ads.
 *
 *   If anything in step 1 ever failed, the banner falls back to a plain
 *   bottom anchor so an ad is still shown and the game still runs.
 */
class BannerAdController(
    private val activity: Activity,
    private val webView: WebView,
    private val adContainer: FrameLayout,
) {
    private var adView: AdView? = null
    private var adHeightDp: Int = 0
    private var retryAttempts: Int = 0
    private var destroyed: Boolean = false
    private var spacerActive: Boolean = false
    private val handler = Handler(Looper.getMainLooper())
    private var retryRunnable: Runnable? = null

    /** Start the SDK and (if configured) auto-load the banner. */
    fun start() {
        if (!AdConfig.ADS_ENABLED) {
            Log.i(TAG, "Ads disabled in AdConfig — game runs fullscreen, no AdMob init.")
            return
        }
        // Official init path. Initialization is async; banner loads in the callback.
        MobileAds.initialize(activity) {
            Log.i(TAG, "Google Mobile Ads SDK initialized: ${MobileAds.getVersion()}")
            if (AdConfig.BANNER_AUTO_LOAD) loadBanner()
        }
    }

    /** Called when the game page finished loading (spacer can be injected). */
    fun onGamePageReady() {
        if (spacerActive) injectSpacerScript()
    }

    /** Called from the game (JS bridge): height of #bar *below* our spacer,
     *  in CSS pixels (1 CSS px == 1 dp). Only used in ABOVE_GAME_CONTROLS. */
    fun onGameBarContentHeight(cssPx: Int) {
        handler.post {
            if (destroyed) return@post
            if (AdConfig.BANNER_POSITION != AdConfig.BannerPosition.ABOVE_GAME_CONTROLS) return@post
            val params = adContainer.layoutParams as FrameLayout.LayoutParams
            params.bottomMargin = (cssPx * activity.resources.displayMetrics.density).roundToInt()
            params.gravity = Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL
            adContainer.layoutParams = params
        }
    }

    private fun loadBanner() {
        if (destroyed || !AdConfig.ADS_ENABLED) return
        if (!isOnline()) {
            Log.i(TAG, "No internet — banner skipped, game continues offline. Will retry.")
            clearReservedSpace()
            scheduleRetry()
            return
        }

        val adWidthDp = bannerWidthDp()
        val adSize = if (AdConfig.BANNER_USE_ADAPTIVE_SIZE) {
            // Anchored adaptive: Google picks the best height for this device.
            AdSize.getCurrentOrientationAnchoredAdaptiveBannerAdSize(activity, adWidthDp)
        } else {
            AdSize.BANNER
        }
        adHeightDp = adSize.getHeightInPixels(activity)
            .let { (it / activity.resources.displayMetrics.density).roundToInt() }
            .coerceAtLeast(50)

        val newAdView = AdView(activity)
        newAdView.adUnitId = AdConfig.activeBannerAdUnitId // exact test id while TEST_MODE
        newAdView.setAdSize(adSize)
        newAdView.adListener = object : AdListener() {
            override fun onAdLoaded() {
                Log.i(TAG, "Test banner loaded (unit=${AdConfig.activeBannerAdUnitId}).")
                retryAttempts = 0
                if (!destroyed) adContainer.visibility = View.VISIBLE
            }

            override fun onAdFailedToLoad(error: LoadAdError) {
                // Never disturb the game: hide banner, hand the space back, retry later.
                Log.i(TAG, "Banner failed (code=${error.code}): ${error.message}")
                adContainer.visibility = View.GONE
                clearReservedSpace()
                scheduleRetry()
            }

            override fun onAdClicked() { Log.d(TAG, "Banner clicked.") }
            override fun onAdImpression() { Log.d(TAG, "Banner impression recorded.") }
            override fun onAdOpened() { Log.d(TAG, "Banner opened overlay.") }
            override fun onAdClosed() { Log.d(TAG, "Banner overlay closed.") }
        }

        adView?.destroy()
        adView = newAdView
        adContainer.removeAllViews()
        adContainer.addView(newAdView)
        applyContainerPlacement()
        applyReservedSpace() // reserve BEFORE load so the board doesn't jump when the ad arrives
        Log.i(TAG, "Requesting banner: unit=${AdConfig.activeBannerAdUnitId}, size=${adSize.width}x${adSize.height}dp")
        newAdView.loadAd(AdRequest.Builder().build())
    }

    private fun bannerWidthDp(): Int {
        val metrics = activity.resources.displayMetrics
        val screenWidthDp = (metrics.widthPixels / metrics.density).roundToInt()
        return (screenWidthDp - 2 * AdConfig.BANNER_HORIZONTAL_MARGIN_DP).coerceAtLeast(280)
    }

    private fun applyContainerPlacement() {
        val params = adContainer.layoutParams as FrameLayout.LayoutParams
        val marginPx = (AdConfig.BANNER_HORIZONTAL_MARGIN_DP *
            activity.resources.displayMetrics.density).roundToInt()
        params.leftMargin = marginPx
        params.rightMargin = marginPx
        params.gravity = when (AdConfig.BANNER_POSITION) {
            AdConfig.BannerPosition.TOP_OF_SCREEN -> Gravity.TOP or Gravity.CENTER_HORIZONTAL
            else -> Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL
        }
        if (AdConfig.BANNER_POSITION != AdConfig.BannerPosition.ABOVE_GAME_CONTROLS) {
            params.bottomMargin = 0
            params.topMargin = 0
        }
        adContainer.layoutParams = params
    }

    /** Reserve exactly the banner's space so the game layout shrinks around it. */
    private fun applyReservedSpace() {
        if (destroyed || adHeightDp <= 0) return
        val density = activity.resources.displayMetrics.density
        val heightPx = (adHeightDp * density).roundToInt()
        when (AdConfig.BANNER_POSITION) {
            AdConfig.BannerPosition.ABOVE_GAME_CONTROLS -> {
                spacerActive = true
                injectSpacerScript()
            }
            AdConfig.BannerPosition.TOP_OF_SCREEN -> {
                val p = webView.layoutParams as FrameLayout.LayoutParams
                p.topMargin = heightPx; webView.layoutParams = p
            }
            AdConfig.BannerPosition.BOTTOM_OF_SCREEN -> {
                val p = webView.layoutParams as FrameLayout.LayoutParams
                p.bottomMargin = heightPx; webView.layoutParams = p
            }
        }
    }

    /** Hand the reserved space back to the game (ad failed / disabled). */
    private fun clearReservedSpace() {
        spacerActive = false
        val p = webView.layoutParams as FrameLayout.LayoutParams
        if (p.topMargin != 0 || p.bottomMargin != 0) {
            p.topMargin = 0; p.bottomMargin = 0; webView.layoutParams = p
        }
        webView.evaluateJavascript(
            "if(window.__prismHeartRemoveAdSpacer)window.__prismHeartRemoveAdSpacer();", null
        )
    }

    /**
     * Inject the spacer into the game's #bar. This adds presentation space
     * only — no game variable, function, art or behaviour is modified.
     * The game's own layout() (listening to 'resize') does the rest.
     */
    private fun injectSpacerScript() {
        if (destroyed || adHeightDp <= 0) return
        val js = """
            (function(){
              try{
                var bar=document.getElementById('bar');
                if(!bar) return;
                var old=document.getElementById('nativeAdSpacer');
                if(old) old.remove();
                var sp=document.createElement('div');
                sp.id='nativeAdSpacer';
                sp.style.cssText='flex:none;width:100%;height:${adHeightDp}px;pointer-events:none;';
                bar.insertBefore(sp, bar.firstChild);
                function report(){
                  try{
                    var h=Math.max(0,(bar.offsetHeight||0)-(sp.offsetHeight||0));
                    if(window.PrismHeartNative) PrismHeartNative.onGameBarContentHeight(h);
                  }catch(e){}
                }
                if(window.__prismHeartBarObserver) window.__prismHeartBarObserver.disconnect();
                window.__prismHeartBarObserver=new ResizeObserver(report);
                window.__prismHeartBarObserver.observe(bar);
                window.__prismHeartRemoveAdSpacer=function(){
                  var s=document.getElementById('nativeAdSpacer');
                  if(s) s.remove();
                  if(window.__prismHeartBarObserver) window.__prismHeartBarObserver.disconnect();
                  window.dispatchEvent(new Event('resize'));
                };
                report();
                window.dispatchEvent(new Event('resize'));
              }catch(e){}
            })();
        """.trimIndent()
        webView.evaluateJavascript(js, null)
    }

    private fun scheduleRetry() {
        if (destroyed || retryAttempts >= AdConfig.BANNER_MAX_RETRY_ATTEMPTS) return
        retryAttempts++
        retryRunnable?.let { handler.removeCallbacks(it) }
        retryRunnable = Runnable { loadBanner() }
        handler.postDelayed(retryRunnable!!, AdConfig.BANNER_RETRY_DELAY_MS)
    }

    private fun isOnline(): Boolean {
        return try {
            val cm = activity.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
            val caps = cm.getNetworkCapabilities(cm.activeNetwork)
            caps?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) == true
        } catch (e: Exception) {
            true // if we can't tell, let the SDK try; its failure is handled gracefully
        }
    }

    /**
     * Hint Shop mode: the shop is a full-screen overlay inside the game.
     * Move the banner to the very top (shop content has matching top
     * padding) so it never covers the shop's buttons; restore the normal
     * reference-image placement when the shop closes.
     */
    fun setHintShopMode(open: Boolean) {
        val params = adContainer.layoutParams as FrameLayout.LayoutParams
        if (open) {
            params.gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL
            params.bottomMargin = 0
            params.topMargin = (10 * activity.resources.displayMetrics.density).toInt()
        } else {
            params.topMargin = 0
            applyContainerPlacement() // restores ABOVE_GAME_CONTROLS / TOP / BOTTOM
            adContainer.layoutParams = params
            return
        }
        adContainer.layoutParams = params
        if (adContainer.visibility != View.VISIBLE && AdConfig.ADS_ENABLED) {
            // keep current visibility; banner shows only after a real load
        }
    }

    fun onPause() = adView?.pause()
    fun onResume() = adView?.resume()

    fun onDestroy() {
        destroyed = true
        retryRunnable?.let { handler.removeCallbacks(it) }
        adView?.destroy()
        adView = null
    }

    companion object {
        private const val TAG = "PrismHeartAds"
    }
}
