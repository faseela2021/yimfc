#!/usr/bin/env bash
# Builds android/build/mfc-attendance.apk. See android/README.md for what it needs.
set -euo pipefail

VERSION_CODE=4     # Raise by one for every APK handed out, or phones refuse the update.
VERSION_NAME=1.3

: "${KEYSTORE:?Set KEYSTORE to the signing key file}"
: "${KEYSTORE_PASSWORD_FILE:?Set KEYSTORE_PASSWORD_FILE to the file holding its password}"
ANDROID_JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}

cd "$(dirname "$0")/.."
out=android/build
rm -rf "$out"
mkdir -p "$out/classes"

bunx vite build --config android/vite.config.ts

javac -nowarn -source 8 -target 8 -bootclasspath "$ANDROID_JAR" -d "$out/classes" \
  $(find android/java -name '*.java')
dalvik-exchange --dex --min-sdk-version=24 --output="$out/classes.dex" "$out/classes"

aapt package -f -F "$out/unaligned.apk" -I "$ANDROID_JAR" \
  -M android/AndroidManifest.xml -S android/res -A "$out/assets" \
  --min-sdk-version 24 --target-sdk-version 34 \
  --version-code "$VERSION_CODE" --version-name "$VERSION_NAME"
(cd "$out" && aapt add unaligned.apk classes.dex)

zipalign -f 4 "$out/unaligned.apk" "$out/mfc-attendance.apk"
apksigner sign --ks "$KEYSTORE" --ks-pass "file:$KEYSTORE_PASSWORD_FILE" "$out/mfc-attendance.apk"
apksigner verify --min-sdk-version 24 "$out/mfc-attendance.apk"
echo "Built $out/mfc-attendance.apk"
