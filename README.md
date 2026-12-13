# Forma Sacra

[Open the hosted studio](https://forma-sacra-studio.leapingcow.chatgpt.site/?open=133)
· [Snapshot user and developer notes](Forma-Sacra%204/README.md)

## iPad review bookmark

[Open the Forma Sacra preview](https://forma-sacra-review-git-ipad-preview-foxroarstudios.vercel.app/) in Safari, sign in to Vercel and add it to Favorites. Reopen this bookmark or reload the tab for each new review. Vercel updates the same address after each successful deployment from `ipad-preview`.

Drawings are saved locally for each site and browser. To bring a drawing from an older preview, open that preview in the browser you used to draw it. Choose **Export → Save editable project** and save the `.formasacra` file to Files. In the bookmarked preview, choose **Open / import** and select that file.

## Source and version map

| Build | Where to find it | Purpose |
| --- | --- | --- |
| v133 | [Hosted studio](https://forma-sacra-studio.leapingcow.chatgpt.site/?open=133) | Current review source. The public studio serves these files with the balanced side panel layout. |
| v129 | [Project archive](Forma-Sacra-GitHub-v129.zip) | A separate snapshot containing web files, Android scripts, tests, and launch assets. |
| v125 | [Root `index.html`](index.html) | A checked-in web snapshot with its assets at the repository root. |
| v119.4 | [`Forma-Sacra 4/dist/`](Forma-Sacra%204/dist/) | The browser snapshot used by the checked-in Android wrapper and the tests below. |

The earlier numbered directories and archives are retained for reference.
[Synergy](https://github.com/Foxroar/SYNERGY) is an earlier rendition kept
separately, as is Sacred Guidance.

The public studio uses `studio-v133/` from the consolidated `main` branch. The older snapshots remain available for reference. The Android wrapper still has its own `dist/` and has not been verified against this web build.

## Working with the checked-in snapshot

Forma Sacra is a browser-based sacred geometry studio. This source package
includes the drawing workspace, Projects gallery, guided course, Compass & Ruler
workshop, and Android wrapper.

## Browser preview

From the repository root, run:

```sh
python3 -m http.server 3000 --bind 127.0.0.1 --directory "Forma-Sacra 4/dist"
```

Then open `http://localhost:3000` on the same computer. To open the hosted
v133 build, use the studio link above.

- Start a separate drawing with **New canvas**. Use **Projects**, beside
  **Open / import** and **Export**, to reopen an earlier drawing.
- Choose **Learn → Quick start** for the workspace basics. Each lesson offers
  **Watch construction** and **Draw it yourself**.
- Open **Manual** from the Inspector or Learn for searchable instructions.
- Choose **Workspace defaults** in the Inspector to save your preferred canvas setup and startup behavior.
- Open **Learn → Compass & ruler** for the illustrated construction workshop.
- Open **Measure** to choose a unit or follow the most recent unit selected
  elsewhere in the workspace.
- When several geometry anchors are close together, use **Next target** and
  **Use target** to choose the exact point for placement.
- Select a circle or lasso two circles and open **Check geometry** to compare
  radii and center spacing. Manual image tracing reports deviation from the
  source points you marked.
- Choose **Export → Print & vector export** to preview print size and inspect
  SVG, PDF, and DXF output options.
- Try **Learn → Vesica challenge** to build and fill a Vesica Piscis, then save
  the result as an editable project.
- Open **Cymatics Studio** from the Inspector or **Study cymatics** in Learn
  for editable frequency rosettes and contours from Cymatica’s default
  square-plate model. Set the size in drawing units, mm, cm, or inches before
  placing. The full Cymatica lab link and PNG reference import are available
  from the studio.
- From the paired Cymatica build, use **Send to Forma Sacra** to review a
  frequency seal or a custom plate over the active drawing. Use **Open / import**
  for a saved `.cymatica` file. The original model settings are retained on the
  placed layer when the drawing is saved.

Read `AGENTS.md` before changing the shared source. It records the header
layout and the browser checks that catch regressions across devices.

With Node.js 20 or later, run both checked-in test files from the repository root:

```sh
node --test "Forma-Sacra 4"/tests/*.test.cjs
```

These tests cover the v119.4 snapshot's Cymatica model and iPad editing logic.

## Android test build

The test APK bundles the web files from the checked-in snapshot and uses a separate Android test package. It supports Android 10 or later. Browser drawings can be transferred by exporting and importing a `.formasacra` project.

Install Java 17 and Android SDK Platform 35, Build Tools 35.0.0, and Platform Tools. Set `JAVA_HOME` and `ANDROID_SDK_ROOT`, then run from the repository root:

```sh
bash "Forma-Sacra 4/android/build-test.sh" /absolute/path/Forma-Sacra-Android-test.apk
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
bash "Forma-Sacra 4/android/build-release.sh" /absolute/path/Forma-Sacra.aab 1 0.81.0
```

Use a higher version code for each new Play upload. Retain an encrypted
backup of the upload keystore and its password separately from the source.

## Launch assets

The v129 project archive contains a `Forma-Sacra/launch/` directory with
the Vesica and Cymatics campaign pages, their videos, and `Vesica-sample.zip`.
The campaign links use `?explore=vesica` and `?explore=cymatics`. The
[launch pilot notes](Pilot.md) cover the sample, session, and print checks.
