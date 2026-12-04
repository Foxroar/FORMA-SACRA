# Forma Sacra Android test build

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
