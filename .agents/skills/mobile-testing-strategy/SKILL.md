---
name: mobile-testing-strategy
description: What to test, on which device, and how deeply, for the client and staff mobile apps, from automated tests to real phones and the days after a release. Read before writing a testing brief or checklist, before planning a device round, and before proposing a mobile store release.
---

# Mobile testing strategy

Agreed with the owner on 2026-12-22. This skill says **what** to test and **where**. [`surface-verification`](../surface-verification/SKILL.md) says **how** to run it. The admin web follows the coding standards («Surface verification»).

Both apps share one React Native codebase, so a wrong colour, text or rule is usually wrong everywhere and the first device finds it. Repeating every screen on every device costs a lot and finds little. Two things do differ per device and are always tested there: **layouts that change shape** and **anything the operating system provides**.

## The five layers

| Layer | What | When |
| --- | --- | --- |
| 1. Automated | Unit, component and integration tests, lint, format check, typecheck | Every push |
| 2. iPhone Simulator | **Every** screen and state in the batch, in both apps, against its board | First device of the round |
| 3. iPad, Android phone, Android tablet | The three groups below, not every screen | After the iPhone findings are fixed |
| 4. Real phones | The final store build, on a real iPhone and a real Android | Before asking the owner to publish |
| 5. After publishing | New error groups and store reviews | Daily for 2 days |

A small change follows the same table, limited to the journeys it affects.

## Layer 3: what runs on each other device

1. **What changes shape.**
   - iPad and Android tablet, portrait and landscape: list and detail side by side, two-column grids, forms, sheets, tiles.
   - Android phone: fonts and line breaks, keyboard over fields, the back button, the tab bar and system bars, notices.
2. **The critical journeys, on every device:** sign in, book a class, cancel it, buy a plan up to the receipt, mark attendance.
3. **The device features** in the next section, on every device whose app uses them.

As a guide, sample about 10 key screens per app on the Android phone and 5 on the Android tablet, on top of groups 2 and 3. These numbers are our own judgement; raise them for a risky batch.

**When a device shows a defect the iPhone did not, widen the check:** look at every screen that uses the same component on that device.

## Device features

These go through the operating system, so passing on iPhone proves nothing about Android. For each one, test allowing the permission, **refusing** it, and trying again after a refusal.

| Feature | App | Simulator or emulator | Real phone |
| --- | --- | --- | --- |
| Choose a photo (receipt, profile photo) | both | yes | yes |
| Take a photo with the camera | staff | no | **required** |
| Choose a file | staff | yes | optional |
| Save the QR to the gallery | both | yes, permission differs by Android version | yes |
| Share a code or a file, open WhatsApp | both | share menu only | **required** for WhatsApp |
| Face ID or fingerprint | both | simulated only | **required** |
| Save and fill the password | both | no | **required** |
| Push notifications: permission, arrival, opening the right screen | both | partial | **required** |
| Copy, kept session after a restart, no connection, launch screen, app icon in light and dark | both | yes | icon and launch screen |

Check the list against the dependencies in each app's `package.json` when a batch adds or upgrades a native library, and add a row for a new one. Upgrading Expo, React Native or a native library puts the whole table in scope.

## Layer 4: real phones

- Test the **final build**, from TestFlight and Play's internal track, never a development build.
- The owner does it on her phones, in about 15 minutes. Give her a short Spanish checklist, one action per line, built from the «required» rows plus the critical journeys. Ask for the Android phone early.
- Store-review Accounts and passwords: [`owner-workflow`](../owner-workflow/SKILL.md) section 3.
- If no real Android is available, say so before she decides to publish, and name what stays untested.

## Judging and reporting

- Compare each screen with its board, and also judge how it looks. A block with open sides, or one that looks unfinished, is a finding even when it matches the board.
- Report pass, fail or **not tested** per layer and device. Never let an untested row read as a pass.
- Fixes found in the round go into the same pull request. Rerun the affected screens on every device already passed.
