# Rovuma GO · native travel client

Independent React Native / Expo app for Android and iOS. Portuguese and English. **Development build, release on hold.** No web runtime, new API, data replica or production credentials. The pre-existing www directory belongs to the legacy Capacitor shell. Leave it untouched.

## First run

From the repository root in PowerShell, with a supported Node 22 LTS installed, run

```powershell
Set-Location mobile
npm.cmd ci
if (-not (Test-Path .env.local)) { Copy-Item -LiteralPath .env.example -Destination .env.local }
```

Fill the three public values in .env.local from an isolated test deployment. No credentials were supplied here. Run `npm.cmd run android -- --device` with an emulator or USB device. On a Mac use `npm run ios -- --device` for a registered iPhone. After installing the development build start Metro with `npm start -- --dev-client`. No connected app is available without the environment.

[Setup and tests](SETUP.md) · [Build profiles and store preparation](BUILD_AND_DEPLOY.md) · [Release decisions](RELEASE_BLOCKERS.md) · [Test evidence](TEST_REPORT.md)

## Code map

- `app` contains the stack and four tabs. Explore finds destinations, bookable and free activities and businesses. Routes manages itineraries and evidence. Community handles posts. Account covers access, preferences, rewards, reservations, guide, help and role-specific tools.
- `src/screens` and `src/components` implement reusable native flows, forms, touch targets, accessibility, media, lists and transitions. `src/state` holds identity, locale, motion and colour preferences. `src/navigation` validates links and role destinations.
- `src/integrations/supabase` holds the client and a copied database type snapshot. `src/auth` manages secure persistence. `src/services` and `src/lib` contain typed operations and adapted domain code. `src/hooks` handles in-memory requests. `src/utils` contains validators. `assets` contains local art. `tests` uses isolated fixtures.
- Identity changes rebuild the QueryClient. One foreground session maintains token refresh and periodic identity checks. Pull to refresh or reconnect to reload. Existing views can remain readable during interruption. No persistent offline database, queued mutations or push service. Check the server after a timeout before repeating a transaction.
- Supabase Auth, PostgREST, Storage and RPCs are used with a publishable key and the signed-in user's credentials. Deployments must enforce RLS, ownership, approval and transaction rules. Pending community photos use private storage, route directions need coordinates and clients never award points. Browser actions are explicitly linked. Browser accounts are separate.

## Review material

[Baseline inventory](INVENTORY.md) · [Initial checklist](IMPLEMENTATION.md) · [Feature parity and omissions](FEATURE_PARITY.md) · [Backend contracts](BACKEND_REQUIREMENTS.md) · [Security](SECURITY_AUDIT.md) · [Privacy](PRIVACY_AUDIT.md) · [Data register](DATA_INVENTORY.md) · [Notice draft](PRIVACY_POLICY_DRAFT.md) · [Terms draft](TERMS_AND_CONDITIONS_DRAFT.md) · [Apple](APP_STORE_CHECKLIST.md) · [Play](GOOGLE_PLAY_CHECKLIST.md) · [Third-party inventory](THIRD_PARTY_LICENSES.md)

Keep this folder independent. Run installation and prebuild here only. Never run a root Capacitor sync as part of this client's build. No changes were made to the original site, server, schema or deployment settings.
