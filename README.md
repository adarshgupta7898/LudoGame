# Ludo

A lightweight, offline, single-player Ludo game for Android: Ruby (you) versus Sapphire (the local bot). Built with Expo SDK 58, React Native, and TypeScript. The game has no online match service, account, or analytics.

## Rules

- Two participants, four tokens each, on a 52-cell shared loop with private five-cell home lanes.
- A six is required to enter a token. A six earns another roll even when no token can move.
- Three consecutive sixes forfeit the turn and return the move to the other player.
- Safe-square rule tests deliberately map player-relative token steps to shared track indices: the human starts at shared index 0, so step 6 lands at index 6 and step 8 lands at index 8. The engine's safe-square rule checks the destination shared index.
- Safe squares are track indexes 0, 8, 13, 21, 26, 34, 39, and 47 (the four starts and four marked star squares). Tokens on these squares cannot be captured.
- On an ordinary track square, a single opponent token is captured and returned to its yard. A stack of two or more opponent tokens is protected.
- A token must reach the end exactly; an overshoot is not a legal move.
- A player wins by finishing all four tokens. Rolling a six, capturing, or finishing a token earns one bonus roll.
- The bot uses the same legal-move generator as the human player. Five difficulty levels are available: Beginner (random with slight progress bias), Easy (captures and entry, limited tactics), Normal (balanced progress/captures/safety), Hard (one-move opponent-threat lookahead), and Expert (two-move opponent-threat lookahead that includes earned bonus rolls).

Track length, entry roll, lane length, safe squares, and six rules are centralized in [src/game/engine.ts](src/game/engine.ts); board geometry and player start positions are centralized in [src/game/board.ts](src/game/board.ts).

## Run on Windows

Prerequisites: Node.js compatible with Expo SDK 58 (Node 22.13 or newer; tested here with Node 24), npm, Android Studio, and Android SDK/emulator tools. In this environment the SDK exists under `%LOCALAPPDATA%\Android\Sdk`, but `ANDROID_HOME` is unset and no emulator is running.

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

The rule tests use Node's built-in test runner and do not require Jest or a device. 45 tests cover: safe-square protection, captures, home-lane privacy, exact finishing, six/extra-roll/forfeit rules, illegal-action rejection, game-over blocking, all five bot difficulty weight configurations, legal-move-only selection, capture preference, threat avoidance, beginner randomness, expert lookahead, and dice uniformity.

## Android emulator

1. Install Android Studio and its Android SDK / emulator tools. Install Android SDK Platform 37 and Android Build Tools 37.0.0 for the checked-in Expo SDK 58 prebuild.
2. In Android Studio, create and start a Pixel emulator (or another portrait Android virtual device).
3. From this directory, run `npm start` and press `a` when Expo reports that the Metro server is ready. Alternatively run `npm run android`.
4. For a release-like installable APK, sign in to Expo/EAS and run `npm run android:preview`. Install the generated APK on an emulator or device. For a local Gradle debug build, set `$env:ANDROID_HOME="$env:LOCALAPPDATA\Android\Sdk"; $env:ANDROID_SDK_ROOT=$env:ANDROID_HOME` first, then run `android\gradlew.bat -p android :app:assembleDebug`.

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

App config blocks Android `INTERNET`, legacy external-storage, and overlay permissions; `VIBRATE` remains for the optional haptics setting. The generated prebuild manifest was inspected and contains only those removal markers plus `VIBRATE`. EAS Build and the Expo development server require network access to build/develop, but the resulting game does not use a network service. Android JavaScript bundle export was verified with `npx expo export --platform android`. The local Gradle debug build could not delete a generated `node_modules/expo-modules-core/.../build/pluginDescriptors` directory; it is an undeletable Windows reparse point in the current workspace dependency tree. No APK/AAB was produced, and no signed native release build has been run. This project is not represented as Play Store ready until a build and the manual checks above pass.
