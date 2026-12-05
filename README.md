# FORMA SACRA

FORMA SACRA is the active version of Foxroar’s sacred geometry drawing studio. It combines precision drafting, repeat and snapping tools, starter constructions, and guided lessons.

- [Open the hosted app](https://forma-sacra-studio.leapingcow.chatgpt.site/?open=121)
- [Read the repository snapshot’s user and developer notes](Forma-Sacra%204/README.md)
- [SYNERGY](https://github.com/Foxroar/SYNERGY) is an earlier rendition kept separately, as is Sacred Guidance.

## Find the right version

| Where | What it is |
| --- | --- |
| Hosted app above | The browser demo. Its exact Git commit has not been verified. |
| [`Forma-Sacra 4/dist/`](Forma-Sacra%204/dist/) | A checked-in browser snapshot from the v119 upload. Use its own README for local testing. |
| [Root `index.html`](index.html), earlier numbered directories, and ZIPs | Earlier checked-in material. Preserved for comparison and recovery; do not assume it matches the hosted app. |

To open the checked-in v119 snapshot locally, run from the repository root:

```sh
python3 -m http.server 8000 --directory "Forma-Sacra 4/dist"
```

Then open `http://localhost:8000`. This previews a repository snapshot, not necessarily the hosted build.

### Before consolidating source

1. Recover the exact source used by the hosted build and verify its provenance.
2. Verify the drawing workspace, project import/export, and Android build paths from that checkout.
3. Select one maintained source location and document the deployment commit. Publish future distributable ZIPs as versioned release assets rather than adding more root copies. Keep existing material until the replacement is verified.

## Forma Sacra Android test build

The test APK bundles the same drafting app as the website and uses a separate Android test package. It supports Android 10 or later. Browser drawings can be transferred by exporting and importing a `.formasacra` project.

Install Java 17 and Android SDK Platform 35, Build Tools 35.0.0, and Platform Tools. Set `JAVA_HOME` and `ANDROID_SDK_ROOT`, then run:

```sh
bash android/build-test.sh /absolute/path/Forma-Sacra-Android-test.apk
adb install -r /absolute/path/Forma-Sacra-Android-test.apk
```

The build uses a local test key. Keep it out of Git and retain it if you need to upgrade an existing test installation. `SYNERGY_TEST_KEYSTORE` can override the default path in the SDK directory.

1. In airplane mode, launch Forma Sacra Test and draw an exact circle.
2. While Repeat is active, drag the stroke-width slider and confirm the circle and repeat preview both update. Place a copy, finish Repeat, then change an existing shape's width and undo it.
3. Rotate the device to landscape and back. Confirm both tool menus remain reachable.
4. Export PNG and open the result in the device's gallery or in **Pictures / Forma Sacra**.
5. Export a project and import it again through **Open / import**. Reopen the app and confirm the drawing persists.

## Google Play release bundle

Install Android SDK Platform 36, Build Tools 36.0.0, a JDK (21 was used for this build),
and Google's bundletool. Set `JAVA_HOME`, `ANDROID_SDK_ROOT`, and `BUNDLETOOL_JAR`.
The release manifest uses the permanent application ID
`com.luxconvergence.formasacra` and targets API 36.

Set `ANDROID_UPLOAD_KEYSTORE` and `ANDROID_UPLOAD_KEY_ALIAS` to sign with your
Google Play upload key. The signing tool can prompt for the password or read it
from `ANDROID_UPLOAD_STORE_PASSWORD` in your environment. If the key password
is different, provide `ANDROID_UPLOAD_KEY_PASSWORD` through your secret store.

```sh
bash android/build-release.sh /absolute/path/Forma-Sacra.aab 1 0.81.0
```

Use a higher version code for each new Play upload. Retain an encrypted
backup of the upload keystore and its password separately from the source.
