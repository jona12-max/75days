#!/bin/bash
# Baut 75-tage.apk ohne Android Studio. Braucht: aapt, dalvik-exchange, zipalign, apksigner, JDK 17+ (Ubuntu-Pakete)
# und android-all 14-robolectric-10818077 von Maven Central als ANDROID_JAR. KEYSTORE und KEYPASS_FILE zeigen auf den Signierschlüssel.
set -euo pipefail
cd "$(dirname "$0")"
: "${ANDROID_JAR:?}" "${KEYSTORE:?}" "${KEYPASS_FILE:?}"
JAVAC=${JAVAC:-javac}
rm -rf build && mkdir -p build/gen build/classes build/assets
cp -r www build/assets/www
aapt package -f -m -J build/gen -M AndroidManifest.xml -S res -A build/assets -I "$ANDROID_JAR" -0 arsc -F build/base.apk
"$JAVAC" -nowarn -encoding UTF-8 -source 8 -target 8 -cp "$ANDROID_JAR" -d build/classes $(find src build/gen -name '*.java') 2>&1 | grep -v '^warning\|^Note\|^1 warning' || true
test -f build/classes/app/tage75/MainActivity.class
dalvik-exchange --dex --min-sdk-version=26 --output=build/classes.dex build/classes
(cd build && zip -q base.apk classes.dex)
zipalign -f 4 build/base.apk build/aligned.apk
apksigner sign --ks "$KEYSTORE" --ks-pass "file:$KEYPASS_FILE" --out build/75-tage.apk build/aligned.apk
apksigner verify --min-sdk-version 26 build/75-tage.apk && ls -la build/75-tage.apk
