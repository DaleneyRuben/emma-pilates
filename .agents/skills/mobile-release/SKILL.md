---
name: mobile-release
description: How a mobile change reaches testers and the stores — OTA or a new store build, the patch/minor/major version standard, the GitHub Actions workflows, and what needs the owner's OK. Read before publishing an OTA, building with EAS, or creating a release branch.
---

# Mobile release

The step-by-step reference is the [mobile release runbook](../../../docs/runbooks/mobile-release.md). The decisions behind it are [ADR-0038](../../../docs/adr/0038-use-eas-build-and-submit-for-manual-mobile-releases.md), [ADR-0039](../../../docs/adr/0039-use-controlled-eas-updates-for-small-mobile-fixes.md), and [ADR-0107](../../../docs/adr/0107-trigger-mobile-releases-from-github-actions.md). This skill is what to decide before you press anything.

## 1. OTA or a store build

- **OTA** (`Publish OTA`): JavaScript, copy and styles only. The `fingerprint` runtime policy (FIX-011) delivers it only to binaries with the same native fingerprint. An OTA never changes `expo.version`.
- **Store build**: anything native. That means a new native module (for example `expo-clipboard`), a config plugin, a permission, an SDK upgrade, or any other change to the fingerprint. Installed apps never receive it as an OTA, so each app that changed needs its own build.
- When the JavaScript calls a new API, the backend has to reach production before testers can use that screen. Until then the screen must degrade gracefully.

### When to make a store build (owner, 2026-11-03)

1. **Always** after a native change (above). Without it the change reaches nobody.
2. **Monthly**, on the first Monday, with `patch`, when OTAs went out since the last store build. A new install then starts from the latest code instead of waiting for an OTA on first launch. A month without changes needs no build.
3. **By the calendar:** Google Play requires the new Android target API level every year (deadline at the end of August), and Expo ships two or three SDKs a year; upgrade at least once a year. Both always need a store build.

Everything else ships by OTA. The free plan's 15 builds per platform a month cover this easily.

## 2. The version standard (owner, 2026-11-03)

Store builds follow semver. Nobody types the version: **Create native release** asks for the bump and computes the number (`scripts/expo-version.mjs`).

| Bump | When | Example |
| --- | --- | --- |
| `patch` (default) | Fixes and adjustments with nothing new to use, or a native build only for a library or a permission | 1.0.2 → 1.0.3 |
| `minor` | Something new that a Client or the team can use | 1.0.3 → 1.1.0 |
| `major` | A full redesign, or a forced update because the old version stops working with the API | 1.4.0 → 2.0.0 |

If a release mixes fixes and something new, it is `minor`. The build number (Android versionCode) is separate: EAS raises it on every build (`appVersionSource: remote`). Decision record: [decisions §18.15](../../../docs/decisiones-emma-pilates.md).

## 3. The path, always through the workflows

1. Once the owner says to merge, merge the change into `main` and wait for that commit's CI to pass.
2. Run **Create native release** with the app and the bump. It opens a `release/<app>-x.y.z` pull request. It merges only after the version is published in the stores, and on her word.
3. Run **Store deploy** from that release branch, with the app and `android`, then `ios`. Android submits to Play's internal track; iOS uploads to App Store Connect and lands in TestFlight. Neither sends anything to App Review. iOS needs the owner's one-time credential setup first ([runbook](../../../docs/runbooks/mobile-release.md#ios-first-testflight-build)).
4. For an OTA, run **Publish OTA** on `preview` first and on `production` after.

A local `eas build` is only the fallback for when Actions or EAS are down. It never replaces the workflows on a normal day, and never runs from an unmerged branch.

## 4. Ask the owner first

- Every store build spends one of the month's 15 free builds per platform. State the count before dispatching one.
- **Store deploy** submits to Play by itself. Run it only with the owner's OK for that release, or let the owner run it herself.
- Staging costs money while it runs. Resume `api` and `worker` to test a release against it and pause them after (AGENTS.md).

## 5. Store checklist

Run this list for **both apps** on every store version and every listing change. The two apps have drifted apart before: Staff had managed publishing off, and both still had old Alpha testers weeks later.

**Before building**
- Decide **OTA or store build** when the batch is planned, not when it ships (§1). Write the decision in the pull request.
- A native version holds every native change that is waiting, such as a new icon or a new module. Count what installed builds will stop receiving over OTA.

**Before sending for review**
- **Real phones.** The final build passed layer 4 of [`mobile-testing-strategy`](../mobile-testing-strategy/SKILL.md) on a real iPhone and a real Android, or the owner knows what stays untested.
- **Graphics first.** Upload the screenshots, the feature graphic and the App Store header **before** the version goes to Apple review. While it is «Waiting for Review», Apple locks them. The only way to change them then is to remove the version from review, which needs her OK.
- **Play listing upload:** upload one file at a time, about 10 s apart. Parallel uploads overwrite each other.
- **AI asset declaration** (Play): ask her every time. Until now the answer has been «No etiquetar».
- **Review accounts** in Play «App content → App access» and App Store «Sign-in information» match the store-review Accounts ([run-script runbook](../../../docs/runbooks/run-script.md)). She types the passwords.
- **Privacy forms, with 1.7.0 (Staff only).** Update both store forms of Emma Pilates Staff: Play «Data safety» gains Health info ([answers](../../../docs/store/play-data-safety.md#data-types-staff-app)) and the App Store «App Privacy» gains Health ([table](../../../docs/store/app-store.md#app-privacy-labels)).
- **Release notes** in es-419: short bullets in her words, one per change a user can notice.

**Store settings, both apps alike** (if one differs, tell her and change it only with her OK)
- Managed publishing is **on** in Play for both apps, so she decides when an approved change goes live.
- Testers: Alpha holds only the studio's own account. Internal testing keeps the «Equipo interno» list for test builds.
- Countries: Bolivia plus every other country, so clients with a foreign store account can install the app.
- Spanish is the only declared language.

**After approval**
- She publishes. Then, on her word, merge the `release/<app>-x.y.z` pull request, and tell her which installed builds still need the new store version before they get OTAs again.
- If Play warns that the deobfuscation file is missing, record it in the backlog. Do not treat it as a blocker.
