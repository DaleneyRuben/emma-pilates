# Follow-up — Pagos · Revisados: the reviewed receipts and who decided each

Targets:

- `design/staff/phone/`:
  - new `E-D02b` (Pagos · Revisados) and `E-D02c` (Revisados · todavía nada), next to `E-D02a`, and their places in `canvas.json`;
  - `E-D02` and `E-D02a` (title and selector);
  - `E-D06`, `E-D06a` and `E-D06b` (who decided);
  - `E-D01a` (the «Todo al día» card opens Pagos).
- `design/staff/tablet/`:
  - new `E-D02bT-pagos-revisados`;
  - `E-D02T-pagos-pendientes`, `E-D02aT-pagos-con-revision` and `E-D04T-revisar-pago` (title and selector).

Written on 2026-12-04. The owner picked option A of the proposal «Propuesta · pagos revisados» (boards `A-pestana-revisados` and `C-ficha-quien-aprobo`).

## Why

Once a receipt is approved or rejected it leaves «Pagos pendientes», and the Administrator has nowhere to look back at it or to see which colleague decided it.

## The change

1. **«Pagos pendientes» becomes «Pagos»** (title and the back label of the screens it opens). Under the «Por confirmar» hero, or under the «Todo al día» line when nothing waits, sits the two-way selector «Por revisar | Revisados», the same one as the client's Mis reservas: a white track, the chosen segment rosa 600 with a white label. «Por revisar» is today's list, unchanged.
2. **«Revisados»** lists the decided transfers, newest decision first, grouped by La Paz day: «Hoy», «Ayer», then «mié 2 dic», each title with «N pagos» at its end, as «Por revisar» has. Each row:
   - the client's initials on a 40 pt disc: rosa 600 with white initials when approved; white with a 1.5 px rosa 400 `#CDA697` rule and rosa 600 initials when rejected or voided;
   - her name, the plan in 13 pt, and a 13 pt 600 line with a 14 pt ✓ or ✕: «Aprobado por Paola · 10:15», «Rechazado por Andrea · 09:40». The decider is named by first name;
   - the amount on the right in Lora 18, struck through when the payment kept no money (rejected or voided). It stays full rosa 600: text is never transparent (follow-up 285), so the board's 70 % is dropped;
   - a chevron. A tap opens the read-only review.
3. **A sale voided after its approval** stays in Revisados with the outlined disc, the ✕, the struck amount and «Anulado por Andrea · 14:30» (the void's time, or its day when it was voided on another day). Cash sales are not listed: nobody reviewed them.
4. **More**: the first 30 show, and «Ver más» (outlined button) under the last day loads the next 30.
5. **Nothing reviewed yet**: one white card with «Todavía no hay pagos revisados.» in 13 pt.
6. **The read-only review** (`E-D06`, `E-D06a`, `E-D06b`): after «Enviado el …», a row with the decider's initials on a 40 pt rosa 600 disc, «Aprobado por Paola Mendoza» (or «Rechazado por …») in 16 pt 600, and «vie 27 nov · 10:15» in 13 pt under it. A voided sale adds a second row the same way, «Anulado por …» with its date and time.
7. **The home's «Todo al día» card** (`E-D01a`) gets a 16 pt chevron on its right and opens Pagos, so Revisados stays reachable when nothing waits.
8. **On a tablet**, Revisados is the list pane and the chosen payment's read-only review stands beside it, the chosen row filled rosa 600 with white words, as «Por revisar» does today.

The boards:

- `E-D02b · Pagos · Revisados`: board `A-pestana-revisados` with the hero, the selector on «Revisados», «Hoy · 3 pagos» (Sofía approved, Mariana rejected, Fabiola approved) and «Ayer · 2 pagos», then «Ver más».
- `E-D02c · Pagos · Revisados todavía vacío`: `E-D02`'s «Todo al día» line, the selector on «Revisados» and the empty card.
- `E-D02`, `E-D02a`: the title «Pagos», the back label unchanged, the selector on «Por revisar».
- `E-D06`: «Aprobado por Paola Mendoza · vie 27 nov · 10:15»; `E-D06a`: «Rechazado por Andrea Vaca Díez»; `E-D06b`: the approval row and «Anulado por Paola Mendoza».
- `E-D01a`: the chevron on the «Todo al día» card.
- `E-D02bT-pagos-revisados`: `E-D02T` on «Revisados», Mariana's rejected receipt (`E-D06a`'s content) beside the list.
- `E-D02T`, `E-D02aT`, `E-D04T`: the title «Pagos» and the selector on «Por revisar».

## Unchanged

- «Por revisar»: its hero, rows, order and copy.
- The review's actions while pending (`E-D04*`, `E-D05*`).
- Every other board.
