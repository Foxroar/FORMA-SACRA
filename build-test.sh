#!/usr/bin/env bash
set -euo pipefail

: "${ANDROID_SDK_ROOT:?Set ANDROID_SDK_ROOT to your Android SDK directory}"
: "${JAVA_HOME:?Set JAVA_HOME to your JDK 17 directory}"
output="${1:?Provide an absolute destination path for the test APK}"
if [[ "$output" != /* || -e "$output" ]]; then
  printf '%s\n' 'Use an absolute APK path that does not already exist.' >&2
  exit 1
fi

root="$(cd "$(dirname "$0")/.." && pwd)"
tools="$ANDROID_SDK_ROOT/build-tools/35.0.0"
platform="$ANDROID_SDK_ROOT/platforms/android-35/android.jar"
stage="$(mktemp -d)"
key="${SYNERGY_TEST_KEYSTORE:-$ANDROID_SDK_ROOT/synergy-test.keystore}"
export PATH="$JAVA_HOME/bin:$PATH"

mkdir -p "$stage/assets/web" "$stage/classes" "$stage/dex"
for asset in index.html app.js constructions.js cymatics.js manual.js style.css manifest.webmanifest forma-sacra-icon.svg forma-sacra-icon-{180,192,512}.png; do
  cp "$root/dist/$asset" "$stage/assets/web/$asset"
done

"$tools/aapt2" link -I "$platform" --manifest "$root/android/AndroidManifest.xml" \
  -A "$stage/assets" -o "$stage/unsigned.apk"
javac --release 8 -classpath "$platform" -d "$stage/classes" "$root/android/MainActivity.java"
jar cf "$stage/classes.jar" -C "$stage/classes" .
"$tools/d8" --min-api 29 --lib "$platform" --output "$stage/dex" "$stage/classes.jar"
(cd "$stage/dex" && zip -q -j "$stage/unsigned.apk" classes.dex)
"$tools/zipalign" -f 4 "$stage/unsigned.apk" "$stage/aligned.apk"

if [[ ! -f "$key" ]]; then
  keytool -genkeypair -keystore "$key" -storepass android -keypass android \
    -alias synergytest -keyalg RSA -keysize 2048 -validity 3650 \
    -dname 'CN=Synergy Local Test'
fi
"$tools/apksigner" sign --ks "$key" --ks-key-alias synergytest \
  --ks-pass pass:android --key-pass pass:android --out "$stage/verified.apk" "$stage/aligned.apk"
"$tools/apksigner" verify --verbose "$stage/verified.apk"
"$tools/zipalign" -c 4 "$stage/verified.apk"
cp "$stage/verified.apk" "$output"
printf 'Test APK written to %s\n' "$output"
