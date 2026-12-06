#!/usr/bin/env bash
set -euo pipefail

: "${ANDROID_SDK_ROOT:?Set ANDROID_SDK_ROOT to an Android SDK with Platform 36 and Build Tools 36.0.0}"
: "${JAVA_HOME:?Set JAVA_HOME to a JDK}"
: "${BUNDLETOOL_JAR:?Set BUNDLETOOL_JAR to the Google bundletool JAR}"

output="${1:?Provide an absolute output path ending in .aab}"
version_code="${2:?Provide a positive Play version code}"
version_name="${3:?Provide a release version name}"
if [[ "$output" != /*.aab || -e "$output" || ! "$version_code" =~ ^[1-9][0-9]*$ ]]; then
  printf '%s\n' 'Use a new absolute .aab path and a positive integer version code.' >&2
  exit 1
fi

root="$(cd "$(dirname "$0")/.." && pwd)"
aapt2="${ANDROID_AAPT2:-$ANDROID_SDK_ROOT/build-tools/36.0.0/aapt2}"
d8="$(dirname "$aapt2")/d8"
platform="$ANDROID_SDK_ROOT/platforms/android-36/android.jar"
stage="$(mktemp -d)"
trap 'rm -rf -- "$stage"' EXIT
export PATH="$JAVA_HOME/bin:$PATH"

mkdir -p "$stage/assets/web" "$stage/res/drawable" "$stage/classes" "$stage/module/dex" "$stage/module/manifest"
cp "$root"/dist/* "$stage/assets/web/"
cp "$root/dist/forma-sacra-icon-192.png" "$stage/res/drawable/forma_sacra_icon.png"
"$aapt2" compile --dir "$stage/res" -o "$stage/resources.zip"
"$aapt2" link --proto-format -I "$platform" --manifest "$root/android/AndroidManifest.release.xml" \
  --version-code "$version_code" --version-name "$version_name" \
  -A "$stage/assets" -o "$stage/linked.zip" "$stage/resources.zip"
unzip -q "$stage/linked.zip" -d "$stage/module"
mv "$stage/module/AndroidManifest.xml" "$stage/module/manifest/"
javac --release 8 -classpath "$platform" -d "$stage/classes" "$root/android/MainActivity.java"
jar cf "$stage/classes.jar" -C "$stage/classes" .
"$d8" --min-api 29 --lib "$platform" --output "$stage/module/dex" "$stage/classes.jar"
(cd "$stage/module" && zip -q -r "$stage/base.zip" manifest dex assets res resources.pb)
java -jar "$BUNDLETOOL_JAR" build-bundle --modules="$stage/base.zip" --output="$stage/release.aab"
java -jar "$BUNDLETOOL_JAR" validate --bundle="$stage/release.aab"
if [[ -n "${ANDROID_UPLOAD_KEYSTORE:-}" ]]; then
  : "${ANDROID_UPLOAD_KEY_ALIAS:?Set the Play upload key alias}"
  signing_flags=()
  if [[ -n "${ANDROID_UPLOAD_STORE_PASSWORD:-}" ]]; then
    signing_flags+=(-storepass:env ANDROID_UPLOAD_STORE_PASSWORD)
  fi
  if [[ -n "${ANDROID_UPLOAD_KEY_PASSWORD:-}" ]]; then
    signing_flags+=(-keypass:env ANDROID_UPLOAD_KEY_PASSWORD)
  fi
  jarsigner -keystore "$ANDROID_UPLOAD_KEYSTORE" "${signing_flags[@]}" "$stage/release.aab" "$ANDROID_UPLOAD_KEY_ALIAS"
  jarsigner -verify "$stage/release.aab"
  printf '%s\n' 'Signed Android App Bundle verified.'
else
  printf '%s\n' 'Unsigned bundle. Set ANDROID_UPLOAD_KEYSTORE and sign before Play upload.'
fi
cp "$stage/release.aab" "$output"
