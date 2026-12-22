# Follow-up 344s: finished blocks on «Mi plan» and «Evaluación nutricional»

Targets: every state of the client's «Mi plan» (C12 and 12T boards, except the «Congelar plan» form: C12i, C12j, C12o, C12q, 12Ti, 12Tj) and «Evaluación nutricional» (C13, C15, 13T and 15T boards). 79 boards change: 70 phone and 9 tablet.

Written 2026-12-22. The conversion of [344q](./344q-brand-book-convert-every-board.md) turned these white cards into blocks with a line above and below. On the devices the owner saw a button between two loose lines and a block with no sides, and asked for these corrections.

## Change

1. **A block with a full-width button has no lines and no side padding.** The button is as wide as the card above it. This covers «Renovar mi plan», «Comprar un plan», «Regularizar mi pago», «Ver lo que viene», «Ver planes», «Elegir turno», «Cambiar fecha» on the second appointment (C15, 15T) and «Reintentar». A block that starts with a title under the rose card («No pudimos confirmar tu pago») keeps 6 px above it, like the section titles.
2. **The days and times block is a closed card**, like the tiles: #FFFDFA, 1 px #DABDB8 on four sides, radius 20, no shadow. It keeps its inside padding, and the day strip is cut at the card's edge as it scrolls. «¿Otra evaluación?» is the same block in every state.
3. **What stays between lines starts and ends with them**: «Empezó», «Congelar plan», the freeze request, notices, the nutritionist and «Anteriores». «Cambias tu cita…» also gets 12 px above its lower line; it had 2.

The loading boards (C12l, C13a) follow the same three rules.

## Untouched

The payment pieces inside the receipt sheet (C15c, C15c2), copy, order, type, colours, the rose card, sheets, the tab bar and every other screen.

## How

`planAndEvaluation` in `docs/design/redesign/kit/marca.cjs`, run by `--convertir`. `revisar-1-7-0.cjs` accepts the closed days and times card and gives 0 failures on 1418 boards.
