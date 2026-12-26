# Follow-up 354: a health pause that two plans share is one pause in the client's file

Targets: `RW-pausa-salud-repartida`, `RW-pausa-salud-repartida-terminar` and `RW-pausa-salud-repartida-futura` in `design/web/`, each with its phone board (`-cel`). All six are new and use the pieces of follow-up 347. A tablet held upright uses the phone's design and a tablet held sideways the computer's.

Written 2026-12-24, after a check of the 1.7.0 branches joined together. Drawn by `docs/design/redesign/kit/pausa-repartida.cjs`; no canvas. Approved by the owner that day (R20).

When a renewal begins inside a health pause, the pause stays on both plans. The file drew each part as a pause of its own: the first said that she could book while she was still paused, and the second offered «Quitar pausa» as if nothing had begun.

- **One block.** Desde (or Empieza) is the first day of the whole pause, Hasta its last one, and Puede reservar desde the day after that.
- **Vence** is the end of the last plan the pause reaches, with the end it had before.
- **La dio** and the note are those of the pause; the renewal is not shown as a change.
- **Once it has begun**, only «Terminar pausa», even when its days on the second plan have not begun. The question names both plans.
- **«Quitar pausa»** only while none of it has begun.
- **No «Cambiar pausa»**: the server moves the days of one plan, not those of two.
- The line «En pausa del… Vence ahora el…» belongs to the 15-day pause and does not appear.

Example: Mariana has used her 8 classes and is paused from Wed 25 Nov to Sun 20 Dec. She renews with 12 classes that begin on Mon 30 Nov. The new plan ended on Tue 29 Dec and, with the 21 days of pause that fall on it, ends on Tue 19 Jan.

Pausas › Decididas shows it as one row too, the same row as today: when it was given, all its days, and the plan it ends on. The server says which rows are one pause (`wholePause`).
