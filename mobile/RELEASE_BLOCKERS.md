# Rovuma GO 0.1.0 release decision

**Hold public distribution.** The current evidence supports local development with fixtures. The [test report](TEST_REPORT.md) records what ran. The APK in the local build directory is a development client for an x86_64 emulator. Do not send it to customers or reviewers.

## What must be resolved

| Area | Who can close it | Evidence to collect |
|---|---|---|
| Test environment | Backend and mobile maintainers | A matching isolated site and Supabase project with disposable roles, active migrations, private buckets, mail callbacks and current legal versions. Run the [staging matrix](TEST_REPORT.md#staging-and-device-matrix) and record cross-account access results. |
| Account deletion | Web and backend maintainers | The December 17 review recorded a 404 for the public deletion page. Verify the deployed public URL and complete the authenticated browser flow from the app. Check the browser identity, recovery, future bookings, last-admin protection, storage cleanup and operator handling of partial failures. Keep the existing server handler in the loop. |
| Community safety | Product, moderation and backend owners | Demonstrate reporting, blocking across devices and surfaces, moderation response and appeal handling. Device-local post hiding alone leaves other surfaces visible. Restrict community features if those safeguards cannot be delivered. |
| Data and terms | Operator and privacy reviewer | Confirm the controller, brand, contact channels, countries, age policy, retention, providers, transfers and rights process. Approve both languages of the notices and reconcile in-app acceptance versions with the deployed site. Verify store disclosures against release builds and actual data flows. |
| Dependencies and build | Mobile maintainer | Recheck the [dependency findings](SECURITY_AUDIT.md#dependency-and-integration-findings), Expo version alignment and native dependencies. Resolve or document residual risks. Build clean Android and iOS candidates and inspect merged permissions, privacy declarations, network settings, URL schemes, backup, logs and development tooling. |
| Store identity and testing | Release owner and QA | Confirm ownership of `com.rovumago.app`, upgrade strategy for the existing shell, build numbers and signing. Test fresh installation and upgrades on hardware. Prepare evidence for accessibility, PT/EN, interrupted operations and reviewer access. |

## Scope decisions before listing

Use the [feature inventory](FEATURE_PARITY.md) to agree what will ship. The app requests reservations for in-person services. Paid promotion, digital subscriptions, checkout and restoration are outside the current build. Check linked pages for unintended purchase paths. Verify game rewards, voucher limits and host terms with the operator.

Business registration, some management tasks, news, email verification, recovery and account deletion depend on the browser. Confirm each handoff works with a separate browser session. Keep push, verified app links and additional server integrations disabled until their [contracts](BACKEND_REQUIREMENTS.md) are ready. Do not advertise web-only or incomplete capabilities.

## Evidence for a release decision

Attach the tested commit, platform build IDs and hashes, environment name, device results, unresolved issues and owner decisions to the release record. Keep login details and personal data out of it. Follow the [Apple](APP_STORE_CHECKLIST.md) and [Google Play](GOOGLE_PLAY_CHECKLIST.md) checklists and the [packaging runbook](BUILD_AND_DEPLOY.md). No signing, external testing, submission or rollout was performed in this review.
