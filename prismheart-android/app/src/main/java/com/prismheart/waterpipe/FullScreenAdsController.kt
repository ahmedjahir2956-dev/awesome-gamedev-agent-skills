package com.prismheart.waterpipe

import android.app.Activity
import android.util.Log
import android.webkit.WebView
import com.google.android.gms.ads.AdError
import com.google.android.gms.ads.AdRequest
import com.google.android.gms.ads.FullScreenContentCallback
import com.google.android.gms.ads.LoadAdError
import com.google.android.gms.ads.interstitial.InterstitialAd
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback
import com.google.android.gms.ads.rewarded.RewardedAd
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback

/**
 * FullScreenAdsController — Rewarded + Interstitial ads.
 *
 * Reward security (by design, no fake checks):
 *  - The game generates a one-time token per request and sends it here.
 *  - The hint reward is granted ONLY inside AdMob's onUserEarnedReward
 *    callback, and the token is echoed back exactly once.
 *  - The game validates the token (must match the pending request and
 *    never have been used before) before adding hints. A dismissed or
 *    failed ad grants nothing. There is no other code path that grants
 *    rewarded hints.
 *
 * Interstitial policy: preloaded quietly, shown ONLY when the game
 * reports a level win (win screen = between levels), at most once per
 * AdConfig.INTERSTITIAL_EVERY_N_WINS wins. Never during gameplay.
 */
class FullScreenAdsController(
    private val activity: Activity,
    private val webView: WebView,
) {
    private var rewardedAd: RewardedAd? = null
    private var interstitialAd: InterstitialAd? = null
    private var winCount: Int = 0

    fun preloadInterstitial() {
        if (!AdConfig.ADS_ENABLED || !AdConfig.INTERSTITIAL_ENABLED) return
        InterstitialAd.load(activity, AdConfig.activeInterstitialAdUnitId,
            AdRequest.Builder().build(), object : InterstitialAdLoadCallback() {
                override fun onAdLoaded(ad: InterstitialAd) { interstitialAd = ad }
                override fun onAdFailedToLoad(error: LoadAdError) {
                    interstitialAd = null
                    Log.i(TAG, "Interstitial not ready: ${error.message}")
                }
            })
    }

    /** Game → native: a level was just won (win screen). */
    fun onLevelWon() {
        if (!AdConfig.INTERSTITIAL_ENABLED) return
        winCount++
        if (winCount % AdConfig.INTERSTITIAL_EVERY_N_WINS != 0) return
        val ad = interstitialAd ?: run { preloadInterstitial(); return }
        ad.fullScreenContentCallback = object : FullScreenContentCallback() {
            override fun onAdDismissedFullScreenContent() { interstitialAd = null; preloadInterstitial() }
            override fun onAdFailedToShowFullScreenContent(error: AdError) { interstitialAd = null; preloadInterstitial() }
        }
        if (!activity.isFinishing) ad.show(activity)
    }

    /** Game → native: player tapped a hint pack. pack ∈ {50,100,150}. */
    fun requestRewarded(pack: Int, token: String) {
        if (pack !in AdConfig.HINT_PACKS) { jsEvent("failed", pack, token, "Unknown pack."); return }
        jsEvent("loading", pack, token, "Loading ad…")
        RewardedAd.load(activity, AdConfig.activeRewardedAdUnitId,
            AdRequest.Builder().build(), object : RewardedAdLoadCallback() {
                override fun onAdLoaded(ad: RewardedAd) {
                    rewardedAd = ad
                    ad.fullScreenContentCallback = object : FullScreenContentCallback() {
                        override fun onAdDismissedFullScreenContent() {
                            rewardedAd = null
                            jsEvent("dismissed", pack, token, "Ad closed. Watch the full ad to earn hints.")
                        }
                        override fun onAdFailedToShowFullScreenContent(error: AdError) {
                            rewardedAd = null
                            jsEvent("failed", pack, token, "Ad could not be shown. Please try again.")
                        }
                    }
                    if (!activity.isFinishing) {
                        // Reward fires ONLY here, on AdMob's confirmation.
                        ad.show(activity) { _ ->
                            jsEvent("reward", pack, token, "Reward confirmed by AdMob.")
                        }
                    } else jsEvent("failed", pack, token, "Ad unavailable right now.")
                }
                override fun onAdFailedToLoad(error: LoadAdError) {
                    rewardedAd = null
                    Log.i(TAG, "Rewarded failed to load: code=${error.code} ${error.message}")
                    jsEvent("failed", pack, token,
                        "No ad available right now (code ${error.code}). Check connection, wait a few minutes and try again 💧")
                }
            })
    }

    private fun jsEvent(event: String, pack: Int, token: String, msg: String) {
        val safeMsg = msg.replace("'", "’")
        val safeToken = token.replace(Regex("[^A-Za-z0-9_-]"), "")
        webView.post {
            webView.evaluateJavascript(
                "window.__phAds&&__phAds.onRewardedEvent('$event',$pack,'$safeToken','$safeMsg');", null)
        }
    }

    companion object { private const val TAG = "PrismHeartAds" }
}
