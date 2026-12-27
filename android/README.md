# ⚔️ Aether Strike — Android APK

Open-world FPS by **Pawan Kumar (Its2Pawan) — Vibe Coder**.
Web version: https://aether-strike-game-v2.vercel.app/

Lightweight native Android shell (plain WebView, no AndroidX, no heavy
libraries) around the full game in `app/src/main/assets/www/index.html`.
Optimized to run smooth on **2GB RAM phones** at high quality settings
in-game (auto quality + FPS guard + resolution cap on low-RAM devices).

## Download / Install (players)

1. Go to the repo **Releases** page.
2. Download `Aether-Strike-vX.Y.Z.apk`.
3. Open it on your phone. If Android asks, allow
   **Install unknown apps** for your browser/file manager.
4. Launch **Aether Strike**, rotate to landscape, press **DEPLOY**.
   No room code — first player hosts the global world automatically.

> The APK is published **only as a GitHub Release asset**.
> It is never committed into the repository code.

## Build locally (developers)

Requirements: JDK 17, Android SDK (platform 34, build-tools 34.0.0).

```bash
./gradlew assembleRelease
# APK: app/build/outputs/apk/release/app-release.apk
```

Debug build:

```bash
./gradlew assembleDebug
```

## Auto-release on GitHub (maintainers)

Workflow: `.github/workflows/release-apk.yml`

- Push a tag like `v1.0.0`, **or** run the workflow manually
  (Actions → *Build and Release Aether Strike APK* → Run workflow).
- CI sets up JDK 17 + Android SDK, builds `assembleRelease`,
  creates a GitHub Release and uploads the APK as a release asset.
- No secrets needed: the release build is signed with the debug key so
  it is directly installable. For Play Store, switch to a real keystore
  stored in GitHub Secrets (never commit a keystore).

## Project structure

```
app/
  build.gradle                  # minSdk 24, targetSdk 34, version 1.0.0
  src/main/
    AndroidManifest.xml         # landscape, fullscreen, hardware accel
    java/com/its2pawan/aetherstrike/MainActivity.java
    assets/www/index.html       # full game (single file, 2GB optimizer injected)
    res/                        # theme, strings, vector launcher icon
.github/workflows/release-apk.yml
gradlew / gradle/wrapper/       # Gradle 8.7 wrapper
```

## 2GB RAM optimizations

- Plain WebView shell, zero AndroidX / third-party runtime deps.
- `hardwareAccelerated=true`, immersive fullscreen landscape.
- Renderer priority `IMPORTANT` so Android does not kill the game first.
- Injected optimizer in the assets copy: on `deviceMemory <= 2GB` or
  `<= 4` cores, `devicePixelRatio` is capped at 1.5 (sharp but light),
  and `window.__AETHER_LOW_RAM__` is set for the game's quality system.
- In-game quality presets LOW → CINEMATIC with FPS guard; on 2GB phones
  keep MEDIUM/HIGH for best balance. ULTRA/CINEMATIC (4K supersampling)
  is for stronger devices.

## Notes

- Multiplayer uses PeerJS/WebRTC (internet required for global world).
- Coins/inventory/settings persist via WebView localStorage.
- Back button: press twice to exit.
