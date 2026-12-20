# Local development

Use [Expo SDK 58's environment matrix](https://docs.expo.dev/versions/), Node 22.13+ on a supported LTS line, npm and Git. The local verification toolchain used Node 22.24.0. Use a short path on Windows for Gradle, NDK and project sources. Do not copy root node_modules, environment files or signing keys. Commands assume the mobile directory. On Windows use npm.cmd and npx.cmd if PowerShell blocks scripts.

```sh
npm ci
node -e "require('node:fs').copyFileSync('.env.example','.env.local',require('node:fs').constants.COPYFILE_EXCL)"
```

The second command is for first setup only. It refuses to overwrite an existing file.

## Environment

| Public variable | Required value |
|---|---|
| EXPO_PUBLIC_SUPABASE_URL | HTTPS origin of the authorised isolated Supabase project, no path |
| EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Matching sb_publishable_ key or legacy public anon JWT |
| EXPO_PUBLIC_SITE_URL | Matching accessible HTTPS origin of the web deployment with /auth/callback allowlisted |

Do not put a service key, database URL with credentials, auth token, mail secret or Stripe key in any Expo variable. Client values are readable. Use the same backend as the corresponding website environment, with its deployed migrations, RLS, buckets, role definitions, mail templates and accepted legal versions. Do not run migrations for this app. Missing or invalid settings disable requests. Restart Metro after changing environment. For production select the real authorised origins only after review. Do not exercise mutations on production.

Use accounts provisioned in the test environment for an ordinary traveller, another unrelated traveller, a business owner and an MFA-enabled admin. Supply known approved and pending records, a bookable slot and private media. Use a test mail inbox. No seeded data or credentials are bundled.

## Android

Install Android Studio, a compatible JDK, platform-tools, SDK platform 37, build-tools matching the generated project, NDK 27.1.12297006 and CMake 3.22.1. Set JAVA_HOME and ANDROID_HOME and add platform-tools and emulator to PATH. For USB enable developer options, authorise debugging on the test device and check `adb devices`. For a virtual phone create a Google APIs AVD in Device Manager. Use its actual name in the following commands.

```sh
emulator -list-avds
emulator -avd YOUR_AVD_NAME
```

In a separate shell for either USB or the running AVD

```sh
adb devices
npm run android -- --device
```

The first invocation generates the local native project and installs a debug client. Choose the intended test device. For USB-only Metro connectivity use `adb reverse tcp:8081 tcp:8081`. Select an isolated checkout with no generated android or ios directories when changing identifiers. For Windows long paths see BUILD_AND_DEPLOY.

## iOS

Use macOS with the SDK-compatible Xcode (26.4 or newer for this SDK line), an iOS simulator runtime, command-line tools and CocoaPods. Use a signed developer team, pair a physical iPhone, trust the Mac and enable Developer Mode if required. Alternatively register an iPhone for an internal EAS development build. Test at the supported minimum and latest OS.

```sh
xcrun simctl list devices available
npm run ios
npm run ios -- --device
```

Run the second command for a simulator or the third for a phone. Windows cannot build a local iOS binary. Expo Go is not the target for native permission and security checks.

## Subsequent sessions

```sh
npm start -- --dev-client --lan
```

Use a trusted private network, select the installed development app or scan its development QR. The native run commands already start Metro unless disabled. Do not start a second server on the same port. Use `npm start -- --dev-client --clear` if Metro's cache is stale. Native plugin or permission changes require a fresh development build.

## Checks

```sh
npm run check
npm run lint
npm test
npm run bundle
npm audit
npx expo install --check
npm run licenses
```

The test suite works without a backend. The bundle command produces local Android and iOS JavaScript exports, not installable apps. The audit and SDK check can return nonzero for the findings in SECURITY_AUDIT. The licence command regenerates the mobile-only package index. For a fresh isolated **preview** install on a dedicated Android emulator with Maestro configured, run `maestro test tests/guest.yaml`. It clears the dev package's test state. Never run it against a real user's installation. Continue with the device matrix in TEST_REPORT.
