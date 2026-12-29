#!/usr/bin/env bash
# APK'yı derler: iki-dunya/cikti/IkiDunya.apk
# Gerekenler (Ubuntu): apt install openjdk-21-jdk aapt apksigner zipalign dalvik-exchange
# Android sınıfları: ANDROID_JAR değişkeni, yoksa Maven Central'dan bir kez indirilir.
set -euo pipefail
cd "$(dirname "$0")"; A=android; B=cikti/ara; rm -rf "$B"; mkdir -p "$B/sinif" "$B/paket/assets"
ANDROID_JAR="${ANDROID_JAR:-$HOME/.cache/iki-dunya/android-34.jar}"
if [ ! -s "$ANDROID_JAR" ]; then mkdir -p "$(dirname "$ANDROID_JAR")"; curl -fL -o "$ANDROID_JAR.yarim" https://repo1.maven.org/maven2/org/robolectric/android-all/14-robolectric-10818077/android-all-14-robolectric-10818077.jar; mv "$ANDROID_JAR.yarim" "$ANDROID_JAR"; fi
aapt2 compile --dir $A/res -o "$B/res.zip"
aapt2 link -I "$ANDROID_JAR" --manifest $A/AndroidManifest.xml --min-sdk-version 24 --target-sdk-version 34 -o "$B/ham.apk" "$B/res.zip"
javac -nowarn --release 8 -encoding UTF-8 -cp "$ANDROID_JAR" -d "$B/sinif" $(find $A/src -name '*.java') 2>&1 | grep -vE '^Picked up|warning' || true
[ -f "$B/sinif/com/ikidunya/oyun/AnaEkran.class" ]
dalvik-exchange --dex --min-sdk-version=24 --output="$B/paket/classes.dex" "$B/sinif"
cp -r www "$B/paket/assets/www"
(cd "$B/paket" && zip -q -X ../ham.apk classes.dex && zip -q -X -r -n .mp4:.woff2 ../ham.apk assets)
zipalign -f -p 4 "$B/ham.apk" "$B/hizali.apk"
K="${ANAHTAR:-$A/test.keystore}"
[ -f "$K" ] || keytool -genkeypair -keystore "$K" -storepass android -keypass android -alias test -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Iki Dunya Test"
apksigner sign --ks "$K" --ks-pass "pass:${ANAHTAR_SIFRE:-android}" --out cikti/IkiDunya.apk "$B/hizali.apk"
apksigner verify --min-sdk-version 24 cikti/IkiDunya.apk; rm -rf "$B" cikti/*.idsig; ls -lh cikti/IkiDunya.apk
