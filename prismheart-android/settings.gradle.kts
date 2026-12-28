pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()        // Google Mobile Ads SDK (play-services-ads) lives here
        mavenCentral()
    }
}
rootProject.name = "PRISMHEART"   // <-- Android Studio project name (safe to rename)
include(":app")
