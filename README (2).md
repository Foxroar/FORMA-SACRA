The active release source in the shared GitHub repository is `Forma-Sacra 4/`. Build web and Android releases from its shared `dist/` directory.

# Forma Sacra

Forma Sacra is a browser-based sacred geometry studio. This source package
includes the drawing workspace, Projects gallery, guided course, Compass & Ruler
workshop, and Android wrapper.

## Browser preview

From the project folder, run `python3 -m http.server 8000 --directory dist` and
open `http://localhost:8000`.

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

Run `node --test tests/cymatics.test.cjs` with Node.js 20 or later to check
the Cymatica model and contour extraction.

## Android test build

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

## Release checks and launch assets

Run `node tests/cymatics.test.cjs`. With Python Playwright and its WebKit browser installed, run `python tests/learn_touch.py` for the study and discovery regressions in two iPad layouts. It serves the checked-out web files through browser request interception and uses fresh browser contexts.

When publishing the web app, serve `dist/` at the site root. Copy the two HTML pages, MP4 files and Vesica-sample.zip from `launch/` into the public `/launch/` directory. Keep the full collection in the owner’s distribution bundle until its sales terms are set. Campaign links use `?explore=vesica` and `?explore=cymatics`. See launch/Pilot.md for the user session and shop checks.
