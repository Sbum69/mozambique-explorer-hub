# Packaging and release runbook

No deployment or signing is authorised by this document. Start in a clean copy of **only the mobile client** with its own package-lock. Exclude www, .verify, .toolchain, .expo, local variables, credentials, generated android/ios, dist and node_modules. Preserve .env.example and .easignore. Do not upload the parent repository. Keep any EAS association separate from the website. Use an approved build environment and signing custodian. Check [Expo variants](https://docs.expo.dev/build-reference/variants/).

| eas.json profile | Identifier | Output |
|---|---|---|
| development | com.rovumago.travel.dev | Internal development client, Android APK or provisioned iPhone |
| simulator | com.rovumago.travel.dev | iOS simulator development client |
| preview | com.rovumago.travel.dev | Internal standalone Android APK or provisioned iPhone |
| production | com.rovumago.app | Store Android App Bundle or signed iOS device archive |

The production identifier is inherited from the web shell. Verify ownership and upgrade intent before signing. Current marketing version is 0.1.0, Android code 1 and iOS build 1. Check both stores' previous builds, increment locally in app.config.ts and synchronise package version and src/lib/app-info.ts. Profiles use local versioning. Production sets APP_VARIANT=production. All other builds use the dev name and scheme. Dev and preview replace each other. Do not install a test build over a customer's app.

## Local packaging

For a project with an isolated development .env.local, Android SDK and Java, on PowerShell

```powershell
npx.cmd expo prebuild --platform android --no-install
Set-Location android
.\gradlew.bat :app:assembleDebug
Set-Location ..
```

This creates android/app/build/outputs/apk/debug/app-debug.apk for Metro. For a local x86_64 emulator append `"-PreactNativeArchitectures=x86_64"` to assembleDebug. On macOS/Linux use `./gradlew :app:assembleDebug`. Prefer a short checkout and a short SDK and Gradle cache path without spaces on Windows. The optional diagnostic init script `-I ../scripts/windows-paths.gradle` changes native object paths and linker flags for a fresh local Windows debug check only. It suppresses some CMake regeneration. Do not use it to release. Use clean standard Linux builders for a release candidate.

For iOS simulator compilation on macOS run `npx expo run:ios --configuration Debug`. For distribution use a reviewed EAS production profile or a properly signed Xcode Archive. Do not distribute unsigned or default debug-signed local release output.

## EAS build commands for the authorised operator

Obtain an approved standalone Expo project with slug rovuma-go-native and matching account. Use the project's assigned UUID in EAS_PROJECT_ID both locally and on the builder. Resolve dynamic config through app.config.ts. Set the three public variables from SETUP for each named development, preview and production environment in the project dashboard. Give them plaintext visibility for client configuration. Verify testing profiles use only isolated data. Keep signing keys in the approved store. No cloud accounts were created.

For a separate standalone directory, in PowerShell

```powershell
npm.cmd ci
$env:EAS_NO_VCS="1"
$env:EAS_PROJECT_ID="YOUR_APPROVED_EXPO_PROJECT_UUID"
npx.cmd eas-cli@latest login
npx.cmd eas-cli@latest project:info
npx.cmd eas-cli@latest device:create
npx.cmd eas-cli@latest build --platform android --profile development
npx.cmd eas-cli@latest build --platform ios --profile development
npx.cmd eas-cli@latest build --platform ios --profile simulator
npx.cmd eas-cli@latest build:run --platform ios --latest
npx.cmd eas-cli@latest build --platform android --profile preview
npx.cmd eas-cli@latest build --platform ios --profile preview
```

Run only needed commands. device:create is for internal iOS hardware. Run build:run for the simulator on a Mac with the correct simulator build selected. Install internal device builds from the approved EAS build details link. Start Metro for development profiles. Insist on proper project identity before allowing credentials or uploads.

After explicit release-build approval, create the store artifacts with

```sh
npx eas-cli@latest build --platform android --profile production
npx eas-cli@latest build --platform ios --profile production
npx eas-cli@latest build:list --limit 5
```

These commands request builds. No auto-submit, OTA publication or store submission is configured. Download the matching AAB and IPA from the authenticated build details. Check hashes, provenance, IDs, release network configuration and permissions. To prepare submission locally

```sh
npm run check
npm run lint
npm test
npm run bundle
npx expo config --type public
java -jar bundletool.jar validate --bundle=RovumaGO.aab
jarsigner -verify -verbose -certs RovumaGO.aab
unzip -l RovumaGO.ipa
```

Use actual downloaded filenames, a verified bundletool release and a Mac for Apple signing and archive validation. Prepare App Store Connect and Play Console metadata, review access, screenshots, disclosures and release notes from the checklists. Keep signing material out of Git. Require written approval before uploading for testing, submitting for review or releasing. Start with a limited rollout. Pause on authentication, payment classification, data loss or privacy incidents. Retain the prior signed build and plan a forward fix with an increased build number.

## Cost assumptions

[Apple membership](https://developer.apple.com/help/account/membership/program-enrollment) is generally US$99 per year and [Google registration](https://support.google.com/googleplay/android-developer/answer/6112435) US$25 once if new accounts are needed. Check taxes, currency, verification and eligible waivers. [Expo](https://expo.dev/pricing) has a free quota and a Starter tier listed at US$19 per month plus usage. EAS is optional if suitable local signing infrastructure exists. Existing Supabase, hosting, email, storage, egress and monitoring costs depend on usage and contracts. Allow separately for a Mac or cloud build capacity, physical devices, moderation staff, translations and professional review. No billing SDK, notification provider, new backend or paid service was activated.
