import java.util.Properties

plugins {
  alias(libs.plugins.android.application)
}

val keystorePropsFile = file("keystore.properties")
val keystoreProps = Properties().apply {
  if (keystorePropsFile.exists()) {
    keystorePropsFile.inputStream().use { load(it) }
  }
}

android {
  namespace = "id.plannerrumahtangga.app"
  compileSdk = 36

  defaultConfig {
    applicationId = "id.plannerrumahtangga.app"
    minSdk = 26
    targetSdk = 35
    versionCode = 1
    versionName = "1.0"
  }

  signingConfigs {
    create("release") {
      val ksFile = file("release-keystore.jks")
      val ksPass = keystoreProps.getProperty("storePassword") ?: System.getenv("ANDROID_KEYSTORE_PASSWORD")
      val keyAliasVal = keystoreProps.getProperty("keyAlias") ?: System.getenv("ANDROID_KEY_ALIAS")
      val keyPass = keystoreProps.getProperty("keyPassword") ?: System.getenv("ANDROID_KEY_PASSWORD")
      if (ksFile.exists() && !ksPass.isNullOrBlank() && !keyAliasVal.isNullOrBlank() && !keyPass.isNullOrBlank()) {
        storeFile = ksFile
        storePassword = ksPass
        keyAlias = keyAliasVal
        keyPassword = keyPass
      }
    }
  }

  buildTypes {
    release {
      isMinifyEnabled = false
      val releaseSign = signingConfigs.getByName("release")
      signingConfig = if (releaseSign.storeFile != null) releaseSign else signingConfigs.getByName("debug")
      proguardFiles(
        getDefaultProguardFile("proguard-android-optimize.txt"),
        "proguard-rules.pro"
      )
    }
  }

  compileOptions {
    sourceCompatibility = JavaVersion.VERSION_17
    targetCompatibility = JavaVersion.VERSION_17
  }

  buildFeatures {
    compose = false
    aidl = false
    buildConfig = false
    shaders = false
  }
}

kotlin {
  jvmToolchain(17)
}

dependencies {
  implementation(libs.androidx.core.ktx)
}
