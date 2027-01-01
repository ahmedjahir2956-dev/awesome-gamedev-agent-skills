plugins {
    id("com.android.application")
    // Kotlin support is built into AGP 9 — no kotlin-android plugin here.
}

// ============================================================================
//  ADMOB APP ID  --  the single place the *App ID* is set for the build.
//  TEST value (Google's official sample App ID) is active right now.
//  For production: replace with YOUR AdMob App ID  ( ca-app-pub-XXXX~YYYY )
//  and set TEST_MODE = false in AdConfig.kt.  See ADMOB-SETUP.md.
// ============================================================================
val admobAppId = "ca-app-pub-3628089782437313~8857546953" // PRODUCTION App ID (owner-provided)

android {
    namespace = "com.prismheart.waterpipe"
    compileSdk = 36

    defaultConfig {
        // ---- App identity: CHANGE THESE to your own before publishing ----
        applicationId = "com.prismheart.waterpipe"   // TODO: your package name
        minSdk = 29                                  // Android 10+
        targetSdk = 36
        versionCode = 12                              // bump for every upload
        versionName = "3.3"                          // user-visible version

        manifestPlaceholders["ADMOB_APP_ID"] = admobAppId
    }

    buildTypes {
        release {
            // R8 code shrinking + obfuscation + resource shrinking (release only).
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

kotlin {
    compilerOptions {
        jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17)
        // play-services-ads 25.6.0 ships Kotlin 2.4 metadata while AGP 9.1's
        // built-in Kotlin compiler reads up to 2.2. The AdMob APIs used here
        // (AdView / MobileAds) are stable, so skipping the metadata check is
        // safe. (Alternative: downgrade play-services-ads below.)
        freeCompilerArgs.add("-Xskip-metadata-version-check")
    }
}

dependencies {
    // Official Google Mobile Ads SDK (native AdMob). This is the ONLY ad SDK.
    implementation("com.google.android.gms:play-services-ads:25.6.0")
    // Google UMP consent (privacy) SDK — used for GDPR/consent + privacy options.
    implementation("com.google.android.ump:user-messaging-platform:4.0.0")
}
