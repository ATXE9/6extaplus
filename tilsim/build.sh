#!/bin/sh
# APK üretir: build/tilsim-eli.apk
# Gerekli (Ubuntu): apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java default-jdk-headless
set -eu
cd "$(dirname "$0")"
[ -f web/lib/hand_landmarker.task ] || ./fetch-libs.sh
JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
KEY=${KEYSTORE:-tilsim.keystore}; PASS=${KEYSTORE_PASS:-android}
rm -rf build; mkdir -p build/classes build/assets
cp -r web build/assets/web
javac -nowarn -encoding UTF-8 -source 8 -target 8 -bootclasspath "$JAR" -d build/classes $(find android/src -name '*.java')
dalvik-exchange --dex --min-sdk-version=24 --output=build/classes.dex build/classes
aapt package -f -M android/AndroidManifest.xml -S android/res -A build/assets -I "$JAR" -F build/raw.apk
(cd build && aapt add raw.apk classes.dex >/dev/null)
zipalign -f 4 build/raw.apk build/aligned.apk
[ -f "$KEY" ] || keytool -genkeypair -keystore "$KEY" -storepass "$PASS" -keypass "$PASS" -alias tilsim -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Tilsim Eli"
apksigner sign --ks "$KEY" --ks-pass "pass:$PASS" --min-sdk-version 24 --out build/tilsim-eli.apk build/aligned.apk
apksigner verify --min-sdk-version 24 build/tilsim-eli.apk && ls -lh build/tilsim-eli.apk
