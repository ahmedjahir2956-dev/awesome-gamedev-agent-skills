# PRISMHEART release hardening (R8).
# Google Mobile Ads + UMP ship their own consumer rules; the rules below
# protect OUR reflective surfaces only:
# - The @JavascriptInterface bridge must keep its method names (JS calls them).
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.prismheart.waterpipe.MainActivity$GameBarBridge { *; }
# Keep annotation visibility for the bridge check above.
-keepattributes *Annotation*
