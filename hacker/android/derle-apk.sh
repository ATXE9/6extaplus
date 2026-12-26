#!/usr/bin/env bash
# Ubuntu: apt install aapt apksigner zipalign dalvik-exchange openjdk-21-jdk-headless
# Güncelleme kurulabilsin diye hep aynı imza.keystore kullanılmalı (repoya konmaz).
set -euo pipefail; cd "$(dirname "$0")"
B=build; FW=${FW:-$B/fw.jar}; V=14-robolectric-10818077; mkdir -p $B
[ -f "$FW" ] || curl -sSfL -o "$FW" https://repo1.maven.org/maven2/org/robolectric/android-all/$V/android-all-$V.jar
rm -rf $B/c $B/gen $B/dex $B/assets; mkdir -p $B/c $B/gen $B/dex $B/assets; cp ../index.html $B/assets/
aapt2 compile --dir res -o $B/res.zip
aapt2 link -I "$FW" --manifest AndroidManifest.xml --java $B/gen -A $B/assets -o $B/ham.apk $B/res.zip
javac -nowarn -Xlint:-options -encoding UTF-8 --release 8 -classpath "$FW" -d $B/c $(find java $B/gen -name '*.java')
dalvik-exchange --dex --min-sdk-version=24 --output=$B/dex/classes.dex $B/c
(cd $B/dex && zip -q ../ham.apk classes.dex)
zipalign -f 4 $B/ham.apk $B/hizali.apk
[ -f imza.keystore ] || keytool -genkeypair -keystore imza.keystore -storepass gecehatti -keypass gecehatti -alias oyun -keyalg RSA -keysize 2048 -validity 12000 -dname "CN=Gece Hatti"
apksigner sign --ks imza.keystore --ks-pass pass:gecehatti --out ../gece-hatti.apk $B/hizali.apk
rm -f ../gece-hatti.apk.idsig; apksigner verify --min-sdk-version 24 -v ../gece-hatti.apk | head -4
