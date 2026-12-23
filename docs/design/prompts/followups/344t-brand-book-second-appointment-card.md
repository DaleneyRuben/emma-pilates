# Follow-up 344t: the second appointment as a closed card

Targets: «Evaluación nutricional» with two appointments: C15 on the phone and 15T on the tablet.

Written 2026-12-22, approved by the owner the same day. It changes [344s](./344s-brand-book-plan-and-evaluation-blocks.md), rule 1, for this block only. Without its lines, the second appointment floated between two notices with no clear start.

## Change

The second appointment is a closed card, the same as the days and times block: #FFFDFA, 1 px #DABDB8 on four sides, radius 20, no shadow, 14 px above and below and 16 px at the sides. «Cambiar fecha» stays inside, as wide as the card's content.

## Untouched

The first appointment's rose card, both notices, «¿Otra evaluación?», «Anteriores», copy, order, type and colours. A released appointment keeps its own block (C13g).

## States with no board

The app also reaches a second appointment that can be cancelled or that misses its receipt. Its actions go inside the same card: «Subir comprobante» as the solid button, «Cambiar fecha» as the outlined one and «Cancelar cita» as the centred link of 344p.

## How

`planAndEvaluation` in `docs/design/redesign/kit/marca.cjs`, run by `--convertir`. `revisar-1-7-0.cjs` accepts the card and gives 0 failures on 1418 boards.
