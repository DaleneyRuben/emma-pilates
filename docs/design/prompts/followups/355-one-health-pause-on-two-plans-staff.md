# Follow-up 355: a health pause that two plans share is one pause in the staff app

Targets, all new, in `design/staff/`: `E-C20e`, `E-C21c`, `E-C23f` and `E-D45a` on the phone; `E-C20eT`, `E-C21cT`, `E-C23fT` and `E-D45aT` on the tablet. They are the staff side of follow-up 354 and use the pieces of follow-up 347.

Written 2026-12-24. Approved by the owner that day (R20). Drawn by `docs/design/redesign/kit/pausa-repartida-equipo.cjs`; no canvas.

When a renewal begins inside a health pause, the pause stays on both plans. The app drew each part as a pause of its own.

- **Her file** has one row, «En pausa hasta el dom 20 dic», with the last day of the whole pause.
- **The pause** heads with its whole days and the day she can book. In place of «Vence», one row for each plan: when it ends, its name and the end it had before. They are the rows of «¿Terminar la pausa hoy?».
- **«La dio»** and the note are those of the pause; the renewal is not shown as a change.
- **No «Cambiar pausa»**: the server moves the days of one plan, not those of two.
- **«Terminar pausa»** once the pause has begun, even when its days on the second plan have not. «Quitar pausa» only until its own first day is over.
- **Pausas** has one row, by who gave it, with all its days.

Example: Andrea has used her 8 classes and is paused from Wed 25 Nov to Sun 20 Dec. She renews with 12 classes that begin on Mon 30 Nov. The first plan ends on Sun 29 Nov (before, Fri 4 Dec) and has no classes left. The second one ended on Tue 29 Dec and, with the 21 days of pause that fall on it, ends on Tue 19 Jan.

The server says which rows are one pause (`wholePause`); the app never works it out from the dates.
