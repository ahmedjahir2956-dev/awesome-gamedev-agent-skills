# PRISMHEART - keep default optimizations safe for Google Mobile Ads SDK.
# (Google Mobile Ads ships its own consumer ProGuard rules; nothing extra is
#  required while minify is disabled. If you enable minify, keep GMS ads:)
# -keep class com.google.android.gms.ads.** { *; }
