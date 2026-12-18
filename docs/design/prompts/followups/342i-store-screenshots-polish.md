# Follow-up 342i: polish of the 342h store set

Written 2026-12-18. The owner likes [342h](./342h-store-screenshots-full-set-after.md) and asked for three details to be polished. Nothing else changes. The ten boards are the same five frames on the phone (1080 × 1920, drawn at 540 × 960) and the iPad 13 (2064 × 2752, drawn at 1032 × 1376).

| # | Problem in 342h | Fix |
| --- | --- | --- |
| 1 | Phone frame 4: the lifted «Tu próxima clase» card half-covered «Hola, Gilian». | The card has only about 10 pt free above and below it in the screen. Lifted at 1.15 × it covered the title above or the «Reservar otra clase» button below. It is now lifted at 1.08 ×, centred on the original, with the same shadow. «Hola, Gilian» stays whole above it and the button whole below. |
| 2 | Phone frame 5: the lifted «GILIAN» card half-covered «Invita a una amiga». | The same fix, at 1.08 ×. «Invita a una amiga» is whole above it, and «Cómo funciona» is whole below. |
| 3 | Tablet frame 3: a large empty area of the iPad screen above the lifted class card. | The iPad is a little smaller (1300 px on the 1032 board, was 1500), and its screen starts at the class detail pane, 165 pt down. It now shows the class card, the Instructora, Lugares and Cancela rows, Sobre la clase and «Reservar esta clase», with no empty band. |

Tablet frames 4 and 5 had the same half-covered-title risk, and they get the 1.08 × callout too. «Hola, Gilian» and «Invita a una amiga» are whole, and so are «Tus próximas clases» and «Cómo funciona». The other tablet frames have no empty band.

Checked at full size and at 200 px. The boards are on the canvas above 342h. Nothing under `design/` or `docs/store/` changes.
