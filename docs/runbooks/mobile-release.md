# Runbook: release the Client and Staff mobile apps

Follows [ADR-0038](../adr/0038-use-eas-build-and-submit-for-manual-mobile-releases.md)
(manual EAS Build and Submit) and
[ADR-0039](../adr/0039-use-controlled-eas-updates-for-small-mobile-fixes.md)
(controlled EAS Updates). Each app (`apps/client-mobile`, `apps/staff-mobile`)
is released separately with its own `eas.json` and store identity
(`com.emmapilates.client`, `com.emmapilates.staff`; ADR-0085).

## Gated: accounts that must exist first

These steps cannot run until the owner sets up the accounts listed in the
backlog's "External accounts and provider gates" table. Done on 2026-10-14
(REL-001, gate 6): the Expo organization `emma-pilates` with one EAS project
per app (`extra.eas.projectId` and `owner` in each `app.json`), and
`expo-updates` with each project's update URL. Also done: both Play Console
apps with Play App Signing and the `play-submit` service account (REL-002,
2026-10-15 and 2026-10-19), and `EXPO_PUBLIC_API_URL` in each project's EAS
`production` environment (the Northflank production API) and `preview`
environment (the staging API, EXT-017).

EAS has three fixed environment names, so the `staging` build profile and
channel read the `preview` environment; there is no `preview` profile or
channel.

Still to come:

- EAS environment variables for readable mobile stacks (EXT-013) in the
  `preview` and `production` environments of both projects (the DSN,
  `EXPO_PUBLIC_ERROR_REPORTING_DSN`, has been set as plain text in all three
  environments since 2026-10-15, through `eas env:set` from each app
  folder): `SENTRY_URL`, `SENTRY_ORG`, and `SENTRY_PROJECT` (plain text, from the application's Advanced settings in Better Stack) with
  `SENTRY_AUTH_TOKEN` (secret, a Telemetry API token). Every profile sets
  `SENTRY_ALLOW_FAILURE` and `SENTRY_DISABLE_AUTO_UPLOAD`, so store builds
  upload no source maps: errors from a binary's embedded bundle stay
  unsymbolicated until an EAS Update replaces it (updates upload theirs, below);
  the native debug-file uploads are off because Better Stack does not take
  them. Never drop `SENTRY_DISABLE_AUTO_UPLOAD`: on iOS the Sentry build phase
  runs the JS bundling through `sentry-cli`, which fails its org check before
  starting it, and `SENTRY_ALLOW_FAILURE` turns that into exit 0, so the app
  ships without `main.jsbundle` and crashes at launch (TestFlight 1.2.1 build
  1, 2026-11-24). An EAS Update must be published with
  `--environment production` (or `preview` for the `staging` channel) so it carries the DSN, and its
  maps go up with `pnpm exec sentry-expo-upload-sourcemaps dist` from the app
  folder afterwards.
- the owner's one-time iOS credential setup on EAS (below, "iOS: first
  TestFlight build"); Android push already works (below).

## Development builds (EAS, no store account needed)

`eas build --platform all --profile development --non-interactive --no-wait`
from the app folder builds the development client for the iOS Simulator and
an Android `.apk` (testing guide, Test 45). Run `eas whoami` first: it must be
`daleneyfernando`, because this Mac also has a work Expo login. Every profile
extends `base` (Node 24.13.0, the workspace's pnpm, and
`SHARP_IGNORE_GLOBAL_LIBVIPS=1`, without which the backend's `sharp` tries to
compile on the macOS builder and the install fails). Each build spends one of
the free plan's monthly builds (15 iOS and 15 Android); a JavaScript change
needs none, a native change needs a new one per app and platform.

## Push credentials (NOT-002)

- **Android:** each app's `google-services.json` (Firebase project
  `emma-pilates`, committed, not a secret) is wired by `googleServicesFile`
  and the `expo-notifications` plugin in `app.json`, so a change to either
  needs a new native build. The FCM V1 service account key sits in each EAS
  project's Android credentials and is used by Expo's servers, so replacing
  it needs no build.
- **iOS:** the APNs key is created and stored on EAS during the first
  TestFlight build (below), and is shared by both apps. Development builds register
  and show pushes sent with `xcrun simctl push` (testing guide, Test 46).
- **Sending:** the worker sends through Expo Push Service with the
  `push-sender` robot's `EXPO_ACCESS_TOKEN`; enhanced push security is on, so
  a release whose worker lacks the token sends nothing (each push fails and is
  reported). Where each credential lives and how to rotate it is in
  [infrastructure](../architecture/infrastructure.md).

## Google Play Internal testing (REL-006)

Since 2026-10-15 both apps exist in the Play Console under the personal
developer account «Daleney Labs» (`docs/architecture/infrastructure.md`).

- **Build:** `eas build --profile production --platform android
  --non-interactive --no-wait` from each app folder spends one of the free
  plan's monthly Android builds. EAS keeps the `versionCode` itself
  (`appVersionSource: remote`, FIX-011): `app.json`'s value is ignored and
  nothing is committed. `EXPO_PUBLIC_API_URL` comes from the EAS
  `production` environment (the Northflank API).
- **First upload by hand:** Google accepts an app's first bundle only through
  the console: Test and release → Testing → Internal testing → Create new
  release → Upload the `.aab` from the build page → release notes in
  `<es-419>` tags → Next → Save and publish. The only expected warning is
  the missing deobfuscation file (R8 is off). Later uploads use
  `eas submit --profile production --platform android` with the Play service
  account `play-submit@emma-pilates.iam.gserviceaccount.com` (REL-002), saved
  on the Expo account and selected on both store identifiers. It may release
  to testing tracks only; production access is added for the Client app at
  REL-007. To replace the key: Google Cloud → IAM & Admin → Service accounts →
  `play-submit` → Keys, create a JSON key, choose it in each app's Expo
  credentials, then delete the old key in Google Cloud.
- **Testers:** the email list «Equipo interno» is shared by both apps; each
  app's Testers tab has the «Join on the web» link. A tester opens it in a
  browser signed in with a listed Google account, accepts, and installs; the
  Play Store on the device must use that same account, or it answers «item
  not found». Until the store listing is reviewed, testers see the
  temporary name `com.emmapilates.<app> (unreviewed)`.
- **Device compatibility:** Play treats some hardware features as required
  because of manifest entries, and hides the app from devices without them.
  `@pilates/mobile-core/optional-features-plugin` declares
  `android.hardware.screen.portrait` (from the portrait lock) and
  `android.hardware.wifi` (from netinfo's `ACCESS_WIFI_STATE`) as
  `required="false"` in both apps, starting with 1.2.1. When a new
  permission makes Play warn that a feature limits compatible devices, add
  that feature to the plugin's list. Changing the list changes the
  fingerprint on both platforms (the plugin is hashed for iOS too, though it
  does nothing there), so it needs a store build of iOS and Android.
- **Text on Android 15 and later:** `@pilates/mobile-core/text-width-plugin`
  gives both apps a text style with `android:useBoundsForWidth="false"`, so a
  text is drawn with the width React Native measured. Without it a short text
  can lose its last word («Ver mi» for «Ver mi reserva»). It only works in a
  native build made with the plugin (1.7.0 and later), not through an OTA.
  React Native does the same from 0.89 (react-native#58280): remove the plugin
  with that upgrade.

## Confirm a Client's email by hand (fallback)

Production sends verification email through Resend since EXT-001
(2026-10-19). Before that, a Client who registered in the app stayed
unverified, and this command was the workaround. Keep it for an email that
does not arrive (a full daily quota, a suppressed address). From the
Northflank `api` shell (Services → `api` → Shell), confirm their queued
verification by email:

```sh
node dist/src/client-email-verification-main.js <their email>
```

It prints `{"event":"client_email_verification","status":"verified"}` (exit
0); `not_found` means no current verification is queued for that address
(already used, expired after 24 hours, or a typo). The command reads the
newest current link with the worker's own checks and sends it to the API's
`POST /api/v1/client-email-verifications` on the same host; the secret is
never printed. Then the Client logs in with their email and password.

## Before every release (local, no account needed)

Run from the commit you intend to release, with CI green for it:

```sh
pnpm --filter @pilates/client-mobile test && pnpm --filter @pilates/staff-mobile test
pnpm --filter @pilates/client-mobile typecheck && pnpm --filter @pilates/staff-mobile typecheck
pnpm check:api && pnpm check:api-compat
EXPO_PUBLIC_API_URL=https://<api-host> pnpm --filter @pilates/client-mobile release:smoke
EXPO_PUBLIC_API_URL=https://<api-host> pnpm --filter @pilates/staff-mobile release:smoke
```

`release:smoke` exports the production, minified Hermes bundles for iOS and
Android and fails if either cannot be built. Then run the Maestro critical
journeys against freshly applied fixtures (see the testing guide, Test 19).

## iOS: first TestFlight build

Gate 9 is open since 2026-11-23: an individual Apple Developer account (Team
ID `SN44D2645V`), the Free Apps Agreement, both bundle IDs registered with no
capabilities, and both App Store Connect apps («Emma Pilates», «Emma Pilates
Staff», Spanish (Mexico); the Staff app shows as «Emma Staff» on the phone).
Each app's `eas.json` has a `production` submit profile for iOS with the team
ID and the app's numeric App Store Connect Apple ID (`ascAppId`, App
Information → General → Apple ID: Client `6838534444`, Staff `6838534425`).
A non-interactive submit cannot look the app up without it, so the Store
deploy workflow refuses `ios` if an app's `ascAppId` goes missing. `ios.config.usesNonExemptEncryption: false` in `app.json`
writes `ITSAppUsesNonExemptEncryption`, so TestFlight asks no export
compliance question. The iOS build number is kept by EAS like Android's
(`appVersionSource: remote`, `autoIncrement` on `production`), starting at 1.

iOS builds run on a pinned Xcode 27 image (`build.base.ios.image` in each
`eas.json`): from April 2027 App Store Connect only accepts uploads built
with the iOS 27 SDK, and builds made with an older Xcode get the warning
email ITMS-90725. Expo SDK 57 defaults to an Xcode 26 image, and an app built
with the iOS 27 SDK launches on iOS 27 only with the UIKit scene life cycle,
so each `app.json` turns it on with `ios.enableSceneSupport` in
`expo-build-properties` (needs `expo` 57.0.23 or later). On Expo SDK 58 the
scene life cycle is the default: remove the property and the pinned image
then.

The owner runs the first build once per app on the Mac, with his own Apple login; EAS
asks for the Apple ID password and the two-factor code in the terminal, and
nobody else types them. Each build spends one of the month's 15 iOS builds.

1. `cd apps/client-mobile && eas whoami` must answer `daleneyfernando`.
2. `eas build --profile production --platform ios` (interactive, from
   `main`). Answer yes to logging in to Apple and pick the team
   `SN44D2645V`. EAS turns on the Push Notifications and Associated Domains
   capabilities from the entitlements, and creates the distribution
   certificate, the App Store provisioning profile, and the APNs key ("Set
   up Push Notifications? → yes, generate a new key"). Leave the build
   running and go on.
3. `eas submit --profile production --platform ios --latest` once the build
   finishes. The first time, choose to generate a new App Store Connect API
   key (if EAS reports no API access, first open App Store Connect → Users
   and Access → Integrations → App Store Connect API and press «Request
   Access» once); EAS stores it, and later submits (and the Store deploy workflow)
   use it without an Apple login.
4. `cd ../staff-mobile` and repeat 1–3. When EAS offers the existing
   distribution certificate, the APNs key, and the API key, reuse them:
   an individual account may hold only a few of each, and one of each
   serves both apps.
5. In App Store Connect, open the app → TestFlight. The build shows
   «Processing» for 10–30 minutes. Then set up internal testing once:
   Internal Testing → «+» → a group such as «Equipo» with
   automatic distribution on, then add testers. Internal testers must be
   users of the App Store Connect account (Users and Access, up to 100);
   they install the TestFlight app on the iPhone and accept the email
   invitation. Internal testing needs no Beta App Review.
6. Do **not** press «Add for Review» or «Submit for Review» on the App Store
   tab, and do not add external testers (that sends the build to Beta App
   Review): the store submission waits for the production reset (REL-019).

From then on, the **Store deploy** workflow builds and uploads with
`ios` (below); every build lands in TestFlight and reaches the internal
group by itself.

## Native release (EAS Build and Submit)

1. Confirm `expo.version` in the app's `app.json`. A native change (new
   native module, permission, SDK upgrade, or a fingerprint-affecting config
   change) needs a new store build, because the `fingerprint` runtime policy
   (FIX-011) ties OTA updates to the native fingerprint rather than the
   marketing version.
2. `cd apps/<app> && eas build --profile production --platform all`
   (`autoIncrement` raises the build number on EAS; `appVersionSource` is
   `remote`, so Android `versionCode` is stored on EAS rather than committed).
3. Install the `staging` profile build (Test 55), or the production build through
   TestFlight/internal testing, and run the Maestro journeys with
   `APP_ID=com.emmapilates.<app>`.
4. `eas submit --profile production --platform ios|android` and publish from
   each store console when review passes.
5. Once the release is live, move the API compatibility baseline to the
   release that is now previous (`apps/backend/openapi/README.md`).

## Small fixes (EAS Update)

Only JavaScript, copy, style, and asset fixes that need no native change:

1. `eas update --channel staging --environment preview --message "<fix>"` and
   verify on a staging build with the same runtime version.
2. `eas update --channel production --message "<fix>" --rollout-percentage 10`.
3. Review launch and error signals; expand with `eas update:edit` or roll back
   with `eas update:republish` of the previous group. Never promote only
   because time passed.

## How often to make a store build (owner, 2026-11-03)

- After every native change: a native module, a config plugin, a permission,
  an SDK upgrade, the icon, the splash, or anything else in `app.json` that
  changes the fingerprint.
- Monthly, on the first Monday, with `patch`, when OTAs went out since the
  last store build, so a new install starts from the latest code.
- At least once a year for Google Play's target API level (deadline at the
  end of August) and an Expo SDK upgrade.

Everything else ships as an OTA. The
[mobile-release skill](../../.agents/skills/mobile-release/SKILL.md) holds
the same standard.

## From GitHub Actions (REL-008, [ADR-0107](../adr/0107-trigger-mobile-releases-from-github-actions.md))

Three workflows replace the workstation commands above. Each is
`workflow_dispatch` only. None runs on merge. All three stop before calling
Expo when the `EXPO_TOKEN` secret is absent. That token is an Expo robot user
of the `emma-pilates` organization, stored by the owner as a GitHub Actions
secret. Until the owner creates it, dispatching a workflow fails at that
check and publishes nothing.

- **Publish OTA** (`mobile-publish-ota.yml`), from `main` only, after that
  commit's CI run is green. Choose channel `preview` first: the workflow
  publishes that gate to the `staging` update channel with `--environment
  preview` (testers use staging builds; there is no `preview` channel).
  Channel `production` is refused unless the preview dispatch of the same
  commit recorded a git note `preview-ota:<app>:<sha>` (notes are fetched
  before the guard and appended so a second app does not overwrite the
  first). Rollout percentage applies to production; EAS takes 0–99 for a
  staged rollout, so 100 publishes without one and reaches everyone. The
  OTA message and rollout are passed through `env:`, never interpolated
  into the script from workflow inputs.
- **Create native release** (`mobile-create-release.yml`) opens a pull
  request from `release/<app>-x.y.z` that bumps that app's `expo.version`.
  Choose the bump: `patch` (the default) for fixes, `minor` for something
  new people can use, `major` for a redesign or a forced update. The
  workflow computes the version; the
  [mobile-release skill](../../.agents/skills/mobile-release/SKILL.md) has
  the standard.
  Merge it only after the store version is published. Merging earlier stops
  OTA updates from reaching installed builds of the previous version.
- **Store deploy** (`mobile-store-deploy.yml`) runs from that release branch.
  Android builds with `eas build --profile production --auto-submit` to
  Play's internal track and spends one free-plan build. iOS does the same
  and uploads to App Store Connect, where the build reaches TestFlight's
  internal group; it needs the one-time setup above (the workflow cannot
  log in to Apple). The workflow does not promote a track to production or
  send anything to App Review.

A local `eas build` remains the fallback when Actions, EAS, or the free
allocation is unavailable. State the build count before dispatching a native
build.
