# Follow-up 340a: the client tablet's Face ID offer as the centred sheet

Written 2026-12-17 as an alignment fix to [340](./340-saved-passwords-phase-1.md). 340 laid the phone's full-width bottom sheet over the tablet's Inicio. On a tablet, the design principles (§2) call for the centred 540 pt sheet, and the app already draws it that way. This brings the boards in line. No owner review is needed, because it follows an approved principle.

## What changes

| Part | Before (340) | After |
| --- | --- | --- |
| Sheet | Full width, attached to the bottom, top corners rounded, grabber | Centred, 540 wide, all corners 28, no grabber, padding 16 / 24 / 24: the same sheet as `05Tc` |
| «Cuándo sale» note | Above the sheet | At the bottom of the board, below the sheet |

The icon, title, button, close ✕, veil, links and copy stay as they are.

## Boards

| Device | Board |
| --- | --- |
| iPad portrait, Face ID | `02Tf-inicio-oferta-de-face-id` |
| iPad landscape, Face ID | `02Tf-inicio-oferta-de-face-id-horizontal` |
| Android tablet, huella | `02Tf-inicio-oferta-de-face-id-android` |

On export these replace 340's boards under the same file names.

## Not changed

- **Phones.** `C01q` and `C02k` keep the bottom sheet.
- **Staff tablet.** `E-A11aT` and its twins already use `A11T`'s centred dialog.
