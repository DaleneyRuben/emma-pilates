# Follow-up — App redesign, batch 10: the staff app on a tablet

Targets: Staff tablet `design/staff/tablet/`: 56 new boards (every inventory state that the sign-in and reference boards of follow-ups [296](./296-app-redesign-system-and-reference-boards.md) and [304](./304-app-redesign-staff-reference.md) did not cover). It also re-exports nine staff phone boards whose sample changed: `E-P06`, `E-D23`, `E-D23b`, `E-D24`, `E-D26b`, `E-F05`, `E-F29`, `E-F29a`, `E-F30`. The exact list with titles is in `docs/design/redesign-coverage/staff-tablet.md`.

Written on 2026-12-01. Batch 10 of the redesign the owner approved as «option 3». It draws every state of `docs/design/missing-boards-2026-11.md`, section «App del equipo en tablet» (ET-A-1 to ET-A-69). With it, every board and every inventory state of the staff app is drawn, on the phone and on the tablet.

## What changes

1. **Every tablet board shows the layout the code renders at 834 pt.** The header on the page's edge and the body in the code's centred column (480 for the sign-in pages, 520, 560, 600 or 640 where the code sets them), stretched between the 16 pt margins where the code only stretches, or the code's own split (Clientas with the file beside the list).
2. **Lists that open a detail sit beside it** (rules 31 and 32), with the chosen row marked: availability, the schedule of each role, invoices, equipment faults, pending payments, freezes, cancelling a class, salaries and their detail, comments and the pay statement. Where the code only stretches the phone layout, that is recorded as an open decision.
3. **Same words and sample data as the phone board of the same state.** Each tablet board reads the phone board's blocks, so both always agree.
4. **Android.** The five-tab bar of an Android tablet (`E-S01T2`) and the phone country picker with its search bar (`E-C05T2`).
5. **Phone samples corrected.** «¡Pago registrado!» names Valentina Arce, the client of that flow; Gabriela Rojas and Camila Rojas show both their branches (Achumani, Norte), as their schedule and history do.

## Decisions taken while drawing

Listed in `docs/design/redesign-coverage.md` under «Decisiones del lote 10 (tablet del equipo)».

## Unchanged

The staff tablet sign-in and reference boards; every other phone board; the client app; the system.
