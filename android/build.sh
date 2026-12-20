#!/usr/bin/env bash
set -euo pipefail
mode="${1:?Use apk or aab}"
output="${2:?Provide a new absolute output path}"
version_code="${3:-163}"
version_name="${4:-0.163-preview}"
: "${ANDROID_SDK_ROOT:?Set ANDROID_SDK_ROOT to an SDK with API 36 and Build Tools 36.0.0}"
: "${JAVA_HOME:?Set JAVA_HOME to JDK 17 or newer}"
[[ "$mode" == apk || "$mode" == aab ]] || { echo 'Use apk or aab' >&2; exit 1; }
[[ "$output" == /*."$mode" && ! -e "$output" && "$version_code" =~ ^[1-9][0-9]*$ ]] || {
  echo 'Use a new absolute output path and a positive integer version code' >&2; exit 1;
}
root="$(cd "$(dirname "$0")/.." && pwd)"
aapt2="${ANDROID_AAPT2:-$ANDROID_SDK_ROOT/build-tools/36.0.0/aapt2}"
tools="$(dirname "$aapt2")"
platform="$ANDROID_SDK_ROOT/platforms/android-36/android.jar"
stage="$(mktemp -d)"
trap 'rm -rf -- "$stage"' EXIT
export PATH="$JAVA_HOME/bin:$PATH"
mkdir -p "$stage/assets/web" "$stage/res/drawable" "$stage/classes" "$stage/module/dex" "$stage/module/manifest"
# Copy the canonical source at build time. Never maintain another web snapshot.
python3 "$root/android/stage-assets.py" "$stage/assets/web"
cp "$root/studio-v133/forma-sacra-icon-192.png" "$stage/res/drawable/forma_sacra_icon.png"
"$aapt2" compile --dir "$stage/res" -o "$stage/resources.zip"
javac --release 8 -classpath "$platform" -d "$stage/classes" "$root/android/MainActivity.java" "$root/android/StudioFiles.java"
jar cf "$stage/classes.jar" -C "$stage/classes" .
"$tools/d8" --min-api 29 --lib "$platform" --output "$stage/module/dex" "$stage/classes.jar"
if [[ "$mode" == apk ]]; then
  "$aapt2" link -I "$platform" --manifest "$root/android/AndroidManifest.xml" \
    --version-code "$version_code" --version-name "$version_name" \
    -A "$stage/assets" -o "$stage/unsigned.apk" "$stage/resources.zip"
  (cd "$stage/module/dex" && zip -q -j "$stage/unsigned.apk" classes.dex)
  "$tools/zipalign" -f 4 "$stage/unsigned.apk" "$stage/aligned.apk"
  key="${FORMA_PREVIEW_KEYSTORE:-$ANDROID_SDK_ROOT/forma-sacra-preview.keystore}"
  if [[ ! -f "$key" ]]; then
    keytool -genkeypair -keystore "$key" -storepass android -keypass android \
      -alias formapreview -keyalg RSA -keysize 2048 -validity 3650 -dname 'CN=Forma Sacra Preview'
  fi
  "$tools/apksigner" sign --ks "$key" --ks-key-alias formapreview \
    --ks-pass pass:android --key-pass pass:android --out "$stage/result.apk" "$stage/aligned.apk"
  "$tools/apksigner" verify --verbose "$stage/result.apk"
  "$tools/zipalign" -c 4 "$stage/result.apk"
  cp "$stage/result.apk" "$output"
else
  : "${BUNDLETOOL_JAR:?Set BUNDLETOOL_JAR to bundletool.jar}"
  "$aapt2" link --proto-format -I "$platform" --manifest "$root/android/AndroidManifest.release.xml" \
    --version-code "$version_code" --version-name "$version_name" \
    -A "$stage/assets" -o "$stage/linked.zip" "$stage/resources.zip"
  unzip -q "$stage/linked.zip" -d "$stage/module"
  mv "$stage/module/AndroidManifest.xml" "$stage/module/manifest/"
  (cd "$stage/module" && zip -q -r "$stage/base.zip" manifest dex assets res resources.pb)
  java -jar "$BUNDLETOOL_JAR" build-bundle --modules="$stage/base.zip" --output="$stage/result.aab"
  java -jar "$BUNDLETOOL_JAR" validate --bundle="$stage/result.aab"
  if [[ -n "${ANDROID_UPLOAD_KEYSTORE:-}" ]]; then
    : "${ANDROID_UPLOAD_KEY_ALIAS:?Set ANDROID_UPLOAD_KEY_ALIAS}"
    flags=()
    [[ -z "${ANDROID_UPLOAD_STORE_PASSWORD:-}" ]] || flags+=(-storepass:env ANDROID_UPLOAD_STORE_PASSWORD)
    [[ -z "${ANDROID_UPLOAD_KEY_PASSWORD:-}" ]] || flags+=(-keypass:env ANDROID_UPLOAD_KEY_PASSWORD)
    jarsigner -keystore "$ANDROID_UPLOAD_KEYSTORE" "${flags[@]}" "$stage/result.aab" "$ANDROID_UPLOAD_KEY_ALIAS"
    jarsigner -verify "$stage/result.aab"
  fi
  cp "$stage/result.aab" "$output"
fi
echo "Built $output from studio-v133"
