package com.prismheart.waterpipe

import android.annotation.SuppressLint
import android.app.Activity
import android.os.Build
import android.os.Bundle
import android.util.Log
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import com.google.android.ump.ConsentRequestParameters
import com.google.android.ump.UserMessagingPlatform
import java.util.concurrent.atomic.AtomicBoolean
import android.widget.FrameLayout

/**
 * MainActivity — your untouched HTML game inside a native WebView,
 * plus the native AdMob banner managed by BannerAdController.
 *
 * The game file (assets/game/index.html) is byte-for-byte your original
 * file. Nothing in it was edited, rebuilt or replaced.
 */
class MainActivity : Activity() {

    private lateinit var webView: WebView
    private lateinit var banner: BannerAdController
    private lateinit var fullScreenAds: FullScreenAdsController
    private val adsStarted = AtomicBoolean(false)

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)
        applyImmersiveFullscreen()

        webView = findViewById(R.id.gameWebView)
        val adContainer = findViewById<FrameLayout>(R.id.adContainer)

        // JS ↔ native bridge (used ONLY to measure the game's bottom bar so
        // the native banner can sit exactly above it — see reference image).
        webView.addJavascriptInterface(GameBarBridge(), "PrismHeartNative")

        webView.settings.apply {
            javaScriptEnabled = true          // the game is JavaScript
            domStorageEnabled = true          // game saves best score / progress in localStorage
            allowFileAccess = true            // load local assets offline
            allowContentAccess = false
            // WebView hardening: the game is a local asset page; it must
            // never read arbitrary device files or mix web content in.
            allowFileAccessFromFileURLs = false
            allowUniversalAccessFromFileURLs = false
            mixedContentMode = android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW
            safeBrowsingEnabled = true
            mediaPlaybackRequiresUserGesture = false // game WebAudio
            loadWithOverviewMode = true
            useWideViewPort = false           // game handles its own responsive layout
            builtInZoomControls = false       // no pinch-zoom fighting touch controls
            displayZoomControls = false
            setSupportZoom(false)
        }
        webView.webChromeClient = object : WebChromeClient() {
            override fun onConsoleMessage(message: android.webkit.ConsoleMessage?): Boolean {
                Log.d("PrismHeartGame", message?.message() ?: "")
                return true
            }
        }
        webView.webViewClient = object : WebViewClient() {
            // Keep the game self-contained: only local asset pages may load
            // inside the WebView; anything else is blocked (no surprise
            // navigations away from the game).
            override fun shouldOverrideUrlLoading(
                view: WebView?, request: WebResourceRequest?
            ): Boolean {
                val url = request?.url?.toString().orEmpty()
                return !(url.startsWith("file:///android_asset/") || url == "about:blank")
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                banner.onGamePageReady() // inject ad spacer if needed
            }
        }

        banner = BannerAdController(this, webView, adContainer)
        fullScreenAds = FullScreenAdsController(this, webView)
        // WebView debugging only in debuggable builds, never in release.
        WebView.setWebContentsDebuggingEnabled(
            (applicationInfo.flags and android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0)
        webView.loadUrl("file:///android_asset/game/index.html") // offline, local
        gatherConsentThenStartAds()
    }

    /** Fullscreen immersive play: hide status + navigation bars (sticky). */
    private fun applyImmersiveFullscreen() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            window.setDecorFitsSystemWindows(false)
            window.insetsController?.apply {
                hide(WindowInsets.Type.statusBars() or WindowInsets.Type.navigationBars())
                systemBarsBehavior =
                    WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            }
        } else {
            @Suppress("DEPRECATION")
            window.decorView.systemUiVisibility =
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY or
                View.SYSTEM_UI_FLAG_FULLSCREEN or
                View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or
                View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or
                View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION or
                View.SYSTEM_UI_FLAG_LAYOUT_STABLE
        }
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) applyImmersiveFullscreen()
    }

    /**
     * Android Back = the game's Escape key:
     *  - during play → opens the pause menu (the game maps Escape → pause)
     *  - on pause/how-to → the game itself handles Escape (resume / go back)
     *  - on the title screen → exits the app
     */
    override fun onBackPressed() {
        webView.evaluateJavascript(
            "(function(){var s=document.querySelector('.screen.on');return s?s.id:'';})()"
        ) { screenId ->
            if (screenId == "\"title\"" || screenId == "null") {
                @Suppress("DEPRECATION") super.onBackPressed()
            } else {
                webView.evaluateJavascript(
                    "window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));",
                    null
                )
            }
        }
    }

    /**
     * Privacy first: request UMP consent; start AdMob only when consent
     * allows it (this session or a previous one). Also tells the game
     * whether a "Privacy settings" option must be offered (EEA/UK).
     */
    private fun gatherConsentThenStartAds() {
        val consentInfo = UserMessagingPlatform.getConsentInformation(this)
        val params = ConsentRequestParameters.Builder().build()
        consentInfo.requestConsentInfoUpdate(this, params, {
            UserMessagingPlatform.loadAndShowConsentFormIfRequired(this) { _ ->
                if (consentInfo.canRequestAds()) startAdsOnce()
                notifyPrivacyAvailability()
            }
        }, { error -> Log.i("PrismHeartAds", "Consent update failed: ${error.message}") })
        if (consentInfo.canRequestAds()) startAdsOnce()
        notifyPrivacyAvailability()
    }

    private fun startAdsOnce() {
        if (!adsStarted.compareAndSet(false, true)) return
        banner.start()
        fullScreenAds.preloadInterstitial()
    }

    private fun notifyPrivacyAvailability() {
        val required = UserMessagingPlatform.getConsentInformation(this)
            .privacyOptionsRequirementStatus ==
            com.google.android.ump.ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED
        webView.post { webView.evaluateJavascript(
            "window.__phAds&&__phAds.setPrivacyAvailable($required);", null) }
    }

    /** Show Google's privacy options form (from the in-game Hint Shop). */
    fun showPrivacyOptions() {
        UserMessagingPlatform.showPrivacyOptionsForm(this) { error ->
            if (error != null) Log.i("PrismHeartAds", "Privacy form: ${error.message}")
            notifyPrivacyAvailability()
        }
    }

    override fun onPause() {
        webView.onPause()
        banner.onPause()
        super.onPause()
    }

    override fun onResume() {
        super.onResume()
        webView.onResume()
        banner.onResume()
    }

    override fun onDestroy() {
        banner.onDestroy()
        webView.destroy()
        super.onDestroy()
    }

    /** Bridge target for the injected ResizeObserver in the game page. */
    inner class GameBarBridge {
        @JavascriptInterface
        fun onGameBarContentHeight(cssHeight: Int) {
            if (::banner.isInitialized) banner.onGameBarContentHeight(cssHeight)
        }

        /** Hint Shop asks for a rewarded ad. pack is validated natively. */
        @JavascriptInterface
        fun requestRewarded(pack: Int, token: String) {
            runOnUiThread { if (::fullScreenAds.isInitialized) fullScreenAds.requestRewarded(pack, token) }
        }

        /** Game reports a level win (interstitials only ever show here). */
        @JavascriptInterface
        fun onLevelWon() {
            runOnUiThread { if (::fullScreenAds.isInitialized) fullScreenAds.onLevelWon() }
        }

        /** Hint Shop opened/closed: move the banner so it covers nothing. */
        @JavascriptInterface
        fun onHintShop(open: Boolean) {
            runOnUiThread { if (::banner.isInitialized) banner.setHintShopMode(open) }
        }

        @JavascriptInterface
        fun requestPrivacyOptions() {
            runOnUiThread { showPrivacyOptions() }
        }
    }
}
