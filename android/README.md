# Readiness Atlas for Android

This is a local synthetic demonstration with a bundled Ghatal map and read-only sample publisher. It uses a WebView over a restricted local HTTPS origin. It starts on Community without a server, and Field tools can save the bundled sample directory. The same English and Bengali web UI powers local search, printing and package validation. The optional location prompt is triggered by the map. The India emergency button opens the system dialer with 112, with the final call action left to the person. Android's file picker supports package imports and exports, and the share sheet can send a card summary or explicitly requested approximate coordinates.

## Build the debug APK

Use JDK 17 or 21, Node 22, Android SDK Platform 36 and SDK Build Tools 35.0.0. Set `ANDROID_HOME` to the SDK directory. The Gradle wrapper pins 8.12 and verifies the distribution checksum.

```sh
npm --prefix app ci
npm --prefix app run build
cd android
./gradlew assembleDebug
```

The debug-signed APK is `android/app/build/outputs/apk/debug/app-debug.apk` from the repository root. On an authorized Android 8.0+ test device with a current system WebView, use `adb install -r app/build/outputs/apk/debug/app-debug.apk` from this directory. Calling 112 is outside test scope. Verify the dialer target without initiating a call. Test location denial, background/resume, file chooser, offline cold start, Bengali rendering, printing and sharing on the device.

A distribution signing key and explicit release authorization are required for any production release. Use the Android Studio signed bundle/APK workflow or configure signing through a local or CI secret store. `./gradlew assembleRelease` can generate an unsigned release artifact. Keep private keys outside the repository.
