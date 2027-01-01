---
name: mobile-testing-strategy
description: What to test, on which device, and how deeply, for the client and staff mobile apps, from automated tests to real phones and the days after a release. Read before writing a testing brief or checklist, before planning a device round, and before proposing a mobile store release.
---

# Mobile testing strategy

Agreed with the owner on 2026-12-22; device rounds were made shorter by the owner's decision of 2026-12-31. This skill says **what** to test and **where**. [`surface-verification`](../surface-verification/SKILL.md) says **how** to run it. The admin web follows the coding standards («Surface verification»).

Both apps share one React Native codebase, so a wrong colour, text or rule is usually wrong everywhere and the first device finds it. Repeating every screen on every device costs a lot and finds little. Two things do differ per device and are tested there: **layouts that change shape** and **anything the operating system provides**.

## The five layers

| Layer | What | When |
| --- | --- | --- |
| 1. Automated | Unit, component and integration tests, lint, format check, typecheck | Every push |
| 2. iPhone Simulator | By hand, **only what the batch changed on screen**, in each app it touches, against its board; then the critical journeys as flows | First device of the round |
| 3. iPad, Android phone, Android tablet | The short list for each device below, not every screen | After the iPhone findings are fixed |
| 4. Real phones | The final store build, on a real iPhone and a real Android | Before asking the owner to publish |
| 5. After publishing | New error groups and store reviews | Daily for 2 days |

A small change follows the same table, limited to the journeys it affects.

**Rules stay in layer 1.** A rule an automated test already covers (a deadline, a price, who may do what) is not repeated by hand on any device. If a rule has no test, write the test instead of checking it by hand.

**Accepted risk (owner, 2026-12-31):** a rules bug that happens only on Android may be seen later. A round before a native store release keeps layer 4 exactly as it is.

## Layer 3: what runs on each other device

| Device | What |
| --- | --- |
| iPad | Only what changes shape, upright and on its side: list and detail side by side, two-column grids, forms, sheets, tiles |
| Android phone | Keyboard over fields, the back button and notices. No pure rule checks. Look for cut text and wrong line breaks in the screenshots of the journeys |
| Android tablet | A short pass of about 5 screens, the ones whose shape changes most |

**The critical journeys run on all four devices, as recorded Maestro flows, never by hand.** Reuse the ones in `apps/*/.maestro`:

| Journey | Flow |
| --- | --- |
| Sign in | `subflows/login.yaml`, inside every flow; wrong password and recovery in the client app's `login-errors-and-recovery.yaml` |
| Book a class and cancel it | client `book-and-cancel-class.yaml` |
| Buy a plan up to the receipt | client `purchase-plan-transfer.yaml` |
| Mark attendance | staff `trainer-attendance.yaml` |

`apps/staff-mobile/.maestro/scripts/run-flows.mjs` runs the flows of either app on one device and prints pass or fail for each. If a batch changes a journey, update its flow in the same pull request.

**Never wait for a real hour.** A check that needs a class already started, a deadline passed or a payment hours old is seeded through a test server with a shifted clock: [`surface-verification`](../surface-verification/SKILL.md) section 5.

**Keep the laptop free during a round.** One device at a time, and nothing heavy beside it: no audits in parallel, no full test suites, no builds. Run those before or after.

**When a device shows a defect the iPhone did not, widen the check:** look at every screen that uses the same component on that device.

## Device features

These go through the operating system, so passing on iPhone proves nothing about Android. Test the ones the batch touches, on the iPhone and the Android phone. For each one, test allowing the permission, **refusing** it, and trying again after a refusal.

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

Check the list against the dependencies in each app's `package.json` when a batch adds or upgrades a native library, and add a row for a new one. A round before a native store release, or an upgrade of Expo, React Native or a native library, puts the whole table in scope.

## Layer 4: real phones

- Test the **final build**, from TestFlight and Play's internal track, never a development build.
- The owner does it on their own phones, in about 15 minutes. Give them a short Spanish checklist, one action per line, built from the «required» rows plus the critical journeys. Ask for the Android phone early.
- Store-review Accounts and passwords: [`owner-workflow`](../owner-workflow/SKILL.md) section 3.
- If no real Android is available, say so before the owner decides to publish, and name what stays untested.

## Judging and reporting

- Compare each screen with its board, and also judge how it looks. A block with open sides, or one that looks unfinished, is a finding even when it matches the board.
- Report pass, fail or **not tested** per layer and device. Never let an untested row read as a pass.
- Fixes found in the round go into the same pull request. Rerun the affected screens on every device already passed.
