# Follow-up 371: two fonts and eight sizes

Decided by the owner on 2026-12-25 (option B). It replaces the type sizes of [344j](./344j-brand-book-crimson-pro-and-type-scale.md) and the capitals over a group of rows.

Targets: every board of `client/phone`, `client/tablet`, `staff/phone`, `staff/tablet` and `web`.

## The rule

Oranienbaum draws big titles and one main figure per block, never under 30 px. Fira Sans draws everything else. Crimson Pro is gone from the apps and the admin web.

| Role | Font | Phone | Tablet | Web |
|---|---|---|---|---|
| Moment, a screen with one big drawing | Oranienbaum | 44, 34 on a 320 wide phone | 64 | |
| Screen title | Oranienbaum | 34 | 34 | 34 |
| Main amount or figure | Oranienbaum | 38 | 38 | 38 |
| Section and total | Fira Sans SemiBold | 20 | 20 | 20 |
| Main button and day number | Fira Sans SemiBold | 17 | 17 | 16 |
| Row (Medium), text (Regular), amount in a list (SemiBold) | Fira Sans | 16 | 16 | 15 |
| Second line, link, tab bar, small button | Fira Sans | 14 | 14 | 14 |
| Short label, day, counter | Fira Sans SemiBold | 12 | 12 | 12 |

- An amount in a list is always Fira Sans.
- A group of rows takes a section title, never small capitals.
- Text still grows up to 1.3 and titles up to 1.2; the large type boards grow by the same factor as before.
- A text field stays at 16 on a phone's browser: Safari zooms into anything smaller.

## What stays untouched

Copy, order, colours, drawings, the phone's own screens, the studio's promotion images, the e-mails (`email/`), the public pages (`public/`) and `system/`.

## How it was applied

`lineas-y-textos.cjs`, in the same pass as [370](./370-soft-lines-only-between-rows.md): 37,054 texts changed. `revisar-lineas-y-textos.cjs` finds no Crimson Pro and no size out of the table.
