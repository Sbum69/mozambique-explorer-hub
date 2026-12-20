# Rovuma GO mobile verification

**20 December 2026 · Windows · version 0.1.0**  
The mobile app is a working-tree addition on `mobile-prod` over `88afb7a`. Checks used Node 22.24.0, Expo 58.1.4 and React Native 0.88.2. The tests used fixtures. No staging credentials, connected account, production mutations or cloud builds were involved.

## Local results

Run the following checks from `mobile/` after [setup](SETUP.md). Local package binaries were invoked with the project toolchain.

| Check | Result | Coverage |
|---|---|---|
| `npm run check` | Pass | Strict TypeScript with no output |
| `npm run lint` | Pass | Expo rules on app, source and tests |
| Repository ESLint on mobile source, tests, scripts and configuration | Pass | 96 files, zero errors and zero warnings. Full website CI was outside this run. |
| `npm test -- --silent` | Pass | 51 tests across six suites |
| `npm run bundle` | Pass | Offline Metro exports for Android and iOS, including local fonts, maps and artwork |

Both Hermes bundles were present. Every asset referenced by the export metadata was found on disk, with 65 entries for Android and 62 for iOS. Without the three public environment values, the client displays the configuration warning. Neither export establishes that a device can connect or complete a booking.

Git reported no tracked changes. The additions were confined to `mobile/`. Both legacy `www` files matched the SHA-256 values in the [baseline inventory](INVENTORY.md).

### Fixture coverage

- **API and identity** verify consent before signup, the callback and legal versions, identity mismatch, MFA, refused acceptance and cancellation, and reward request IDs.
- **Domain** covers session persistence and interruption, damaged storage recovery, safe origins, images, links, route eligibility, booking capacity, Maputo dates, coordinates, vouchers, PDF escaping and pagination errors.
- **UI and navigation** cover disabled actions, registration defaults, generic failure messages, offline retry, deletion confirmation and guest search through the detail screen.
- **Media and guide** cover denied camera access, picker cancellation, remote URI rejection and bilingual topic consistency.

Two regressions are covered in this run. A failed sign-out stops the browser deletion handoff even while profile access is gated. A damaged session marker can be cleared with its remaining chunks before another login. The storage tests use memory and the UI tests mock external calls.

## Android development artifact

The December 17 Gradle log records a successful `:app:assembleDebug` after Windows path adjustments. On December 20 the existing APK was inspected with Android SDK `aapt dump badging` and `aapt dump xmltree`. No new native binary was built for the JavaScript changes. This client loads the current code from Metro.

| Property | Observed value |
|---|---|
| Local file | `android/app/build/outputs/apk/debug/app-debug.apk` (ignored by Git) |
| Size | 103,669,387 bytes |
| SHA-256 | `B97116906D564FAEB15797A108C182DB607C059644BBA2378041397EA4F99A84` |
| Package | `com.rovumago.travel.dev`, version 0.1.0, code 1 |
| Architecture | x86_64 only |
| Android API | Minimum 24, target 36, compile 37 |
| Flags | Debuggable, backup disabled, cleartext traffic allowed |

The manifest includes camera, coarse and fine location, vibration, internet, network and Wi-Fi state, local networking, multicast, an app-scoped receiver permission and `SYSTEM_ALERT_WINDOW`. No microphone, background location, broad media/storage, ad ID or notification permission appeared. The generated debug manifest explicitly permits cleartext and overlays. Inspect a clean release manifest independently. The stored iOS configuration also includes developer network discovery entries. Check the final archive after Xcode's release processing.

The December 17 npm audit snapshot reports 26 moderate entries and no high or critical entries. This run did not refresh the advisory data. See the [security review](SECURITY_AUDIT.md) for Expo dependency alignment and follow-up checks.

## Staging and device matrix

All rows below remain **unverified**. Use isolated accounts and test records. Record OS, device, build identifier, locale, expected and actual outcome, and redacted evidence for each case. Test a clean install and upgrade on Android and iOS, including a physical phone on each platform.

| Area | Exercise | Expected result |
|---|---|---|
| Guest discovery | Run `tests/guest.yaml` on a disposable Android preview install. Switch PT/EN, filter each catalogue, open a map item and try an unavailable ID. | Public content works without login. Exact IDs open, unavailable records show feedback and missing coordinates offer no directions. |
| Authentication | Confirm email on a second device, recover a password, exercise MFA and legal gates, revoke a session and change accounts offline and online. | Role destinations and gates hold. Previous account data, private images and cached actions are inaccessible after switching. |
| Account rights | Export, cancel deletion, simulate sign-out failure, then complete deletion with a disposable user and a separate browser session. | The correct user confirms on the website. Verify server cleanup, retained records, failure handling and login rejection after deletion. |
| Reservations | Request the last slot from two accounts, interrupt the response, check history, cancel and exercise host decisions around Maputo midnight. | Capacity is enforced, no blind resubmission occurs, and only the correct customer or host can act. |
| Routes and community | Try unpublished records, signed photos, denied permissions, interrupted uploads, partial and completed routes, resets and proof-protected edits. | Pending content and private objects stay restricted. Completion and progress follow server decisions. Free activities offer no booking. |
| Rewards and moderation | Repeat a redemption, validate vouchers, report a post and attempt privileged reads as an unrelated user, business and MFA admin. | No duplicate credit, redemption or notification. Access follows role and ownership. Record gaps in blocking and reporting. |
| Device behaviour | Test backgrounding, cold restart, poor connectivity, large text, screen readers, reduced motion, dark mode, keyboard, back navigation and tablets. | Sensitive screens stay protected, important controls remain reachable and failures offer a safe recovery path. |

No Maestro session, native iOS compile, hardware run, signed store artifact or live service verification is recorded. See [release blockers](RELEASE_BLOCKERS.md) before distribution.
