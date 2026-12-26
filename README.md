# Ludo

A lightweight, offline Ludo game built with Expo SDK 58 and React Native 0.88.2. Choose one human player and one to three local bots. The game has no online match service, account, or analytics.

## Architecture

- `src/app/` contains the Expo Router stack and the setup/game screen lifecycle.
- `src/game/` contains the rules engine, board routes, five bot strategies, preferences, sound playback, and animation timing helpers.
- `src/components/` contains the setup screen and responsive SVG board; the board component overlays animated, selectable tokens on the static board artwork.
- `tests/` uses Node's built-in test runner for engine, bot, board geometry, setup, animation, and audio-controller behavior.
- `assets/sounds/` contains the local sound effects. Game preferences and match statistics are stored locally with AsyncStorage.

## Rules

- Two, three, or four participants (one human and the remaining local bots), four tokens each, on a 52-cell shared loop with private five-cell home lanes.
- A six is required to enter a token. A six earns another roll even when no token can move.
- Three consecutive sixes forfeit the turn and return the move to the other player.
- Safe-square checks use absolute shared-track indexes, not player-relative steps. For example, a red token starting at index 0 reaches track indexes 6 and 8 after six and eight steps.
- Safe squares are track indexes 0, 8, 13, 21, 26, 34, 39, and 47 (the four starts and four marked star squares). Tokens on these squares cannot be captured.
- On an ordinary track square, a single opponent token is captured and returned to its yard. A stack of two or more opponent tokens is protected.
- A token must reach the end exactly; an overshoot is not a legal move.
- A player wins by finishing all four tokens. Rolling a six, capturing, or finishing a token earns one bonus roll.
- The bot uses the same legal-move generator as the human player. Five difficulty levels are available: Beginner (random with slight progress bias), Easy (captures and entry, limited tactics), Normal (balanced progress/captures/safety), Hard (one-move opponent-threat lookahead), and Expert (two-move opponent-threat lookahead that includes earned bonus rolls).

Track length, entry roll, lane length, safe squares, and six rules are centralized in [src/game/engine.ts](src/game/engine.ts); board geometry, player seating, and start positions are centralized in [src/game/board.ts](src/game/board.ts).

## Run on Windows

Prerequisites: Node.js compatible with Expo SDK 58 (Node 22.13 or newer), npm, Android Studio, and Android SDK/emulator tools.

```powershell
npm install
npm start
```

The Expo terminal menu allows you to press `a` to open the configured Android emulator. Or run `npm run android` to start Expo and request the Android target. To play on a physical device, install Expo Go and scan the QR code while the device and development computer can reach one another on the local network. The packaged game itself works offline.

## Automated checks

```powershell
npm test
npm run typecheck
npm run lint
npx expo-doctor
```

The tests use Node's built-in test runner and do not require Jest or a device. They cover safe-square protection, captures, home-lane privacy, exact finishing, six/extra-roll/forfeit rules, illegal-action rejection, game-over blocking, all five bot difficulty levels, legal-move-only selection, capture preference, threat avoidance, expert lookahead, dice distribution, seating, board geometry, sound events/playback, and local preferences.

## Android emulator

1. Install Android Studio and its Android SDK / emulator tools. This project targets Android SDK Platform 37 and Build Tools 37.0.0.
2. In Android Studio, create and start a Pixel emulator (or another portrait Android virtual device).
3. From this directory, run `npm start` and press `a` when Expo reports that the Metro server is ready. Alternatively run `npm run android`.
4. To create an EAS internal-distribution APK, sign in to Expo/EAS and run `npm run android:preview`. EAS builds remotely and returns its artifact URL.
5. A local `assembleRelease` build uses the Android debug keystore and is for testing only. In this OneDrive workspace, stage the project at a short path outside OneDrive first; the verified local build also needed `-DCMAKE_OBJECT_PATH_MAX=240` in `android/app/build.gradle` under `android.defaultConfig.externalNativeBuild.cmake.arguments` to keep Ninja paths within Windows limits. Then set `$env:ANDROID_HOME="$env:LOCALAPPDATA\Android\Sdk"; $env:ANDROID_SDK_ROOT=$env:ANDROID_HOME` and run `.\android\gradlew.bat -p android :app:assembleRelease`. The output is `android\app\build\outputs\apk\release\app-release.apk`. This CMake setting was applied only in the temporary build copy, not to the project configuration.

If the Android emulator is not detected, open it manually from Android Studio Device Manager, then rerun `npm run android`.

## Android release / Google Play preparation

The checked-in EAS profiles produce an internal APK and a production Android App Bundle (AAB). Before using the production profile:

1. Replace `com.example.ludo` in `app.json` with an application ID you own and intend to keep permanently. A Play Store app cannot change its package ID after publication.
2. Review the app icon/adaptive icon and splash screen. Existing referenced assets are Expo starter imagery and should be replaced with original Ludo branding before publication.
3. Create/sign in to an Expo account, then run `npx eas-cli@latest build --platform android --profile production` (or `npm run android:release`). EAS can generate and manage the Android signing key; keep recovery/export details secure.
4. Test the signed AAB via a Google Play internal testing track and verify the final manifest, app startup, offline gameplay, data persistence, target SDK, screen sizes, and accessibility on physical devices.
5. Set app version and increment Android `versionCode` for future releases. The production EAS profile enables automatic version increments; understand EAS local app-version behavior before releasing subsequent builds.
6. Complete Play Console store listing, original screenshots/feature graphic, content rating, target audience, Data safety form, privacy policy if required by your declarations/collection, and any developer verification requirements. Do not claim certifications without evidence.
7. Meet the current Google Play account testing requirements, review policy and target API requirements, upload the AAB, and submit for review.

The Android app blocks `INTERNET`, legacy external-storage, overlay, and microphone permissions. `VIBRATE` is retained for optional haptics; `expo-audio` playback is enabled without audio recording. The app also includes Expo Audio's playback service configuration. The game itself has no network-backed features. EAS Build and Expo development may require network access.

## Build status and limitations

The latest local `assembleRelease` build succeeded on 26 December 2026 from a short-path staging copy outside OneDrive. The APK at `android/app/build/outputs/apk/release/app-release.apk` is 110,468,554 bytes (about 105.3 MiB), contains `arm64-v8a`, `armeabi-v7a`, `x86`, and `x86_64`, and passed `apksigner verify` using APK Signature Scheme v2. It is signed by the Android debug certificate (SHA-256 `fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c`), not a production key. Its package ID is `com.example.ludo`, version name is `1.0.0`, version code is `1`, and target SDK is `36`. No emulator or device was connected, so installation and gameplay were not tested. No Play Store AAB was produced.

The package ID remains the placeholder `com.example.ludo`; replace it with an owned, permanent application ID before publishing. The final APK manifest contains the media-playback foreground-service permissions, `MODIFY_AUDIO_SETTINGS`, `VIBRATE`, `ACCESS_NETWORK_STATE`, and `WAKE_LOCK`; it does not contain `INTERNET`, microphone, legacy storage, or overlay permissions.

The npm audit initially found 17 advisories. Compatible transitive updates reduced that to 7 (5 moderate, 2 high). A GitHub Security Advisories scan additionally identified 11 CVEs (9 medium, 2 high; no critical) in `css-what`/`domutils` through `react-native-svg` and `minimatch` through Expo fingerprint. Patched releases require major upgrades (`css-what` 8, `domutils` 4, `minimatch` 11); npm's proposed clean fixes also require incompatible major changes, including downgrading Expo to SDK 52 or changing the `react-native-svg` major. These were deferred rather than forcing potentially incompatible transitive upgrades, so dependency security remediation is not complete.

The installed ESLint 9.39.5 package also emits an upstream unsupported-version warning during install; lint currently passes, but a tooling upgrade remains to be evaluated.

Before a store release, review the app branding, package ID, versioning, permissions, target SDK, privacy declarations, and Play Console requirements, then test the signed release on supported physical devices. The app has not been claimed as Play Store ready.
