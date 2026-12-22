# Follow-up 344u: finished blocks on every client and staff board

Targets: every client and staff board, phone and tablet, portrait and landscape. 1,082 boards change.

Written 2026-12-22. The conversion of [344q](./344q-brand-book-convert-every-board.md) turned white cards into blocks with a line above and below. [344s](./344s-brand-book-plan-and-evaluation-blocks.md) and [344t](./344t-brand-book-second-appointment-card.md) finished those blocks on two screens; this follow-up applies the same rules to the rest. The owner approved the sample on 2026-12-22 with five details: «sí, aplícalo a todas con los cinco detalles».

## Rules

1. **A block with full-width buttons, fields or options has no lines and no side padding.** The controls are as wide as the content above them, with 6 px above the block.
2. **A calendar or a day picker is a closed card**, like the tiles: #FFFDFA, 1 px #DABDB8 on four sides, radius 20, no shadow, with its inside padding.
3. **What stays between lines starts and ends with them.** The left icon or text, the right text and the visible tip of the arrow touch the ends of the line.
4. **Two lines almost touching become one.** Less than 16 px apart with nothing between them, the second block loses its top line. Next to a closed card, the card's border is the line.

A block that would float after losing its lines becomes a closed card: «Tu primera clase» inside a class, each branch of «El estudio» when there are several, and «Sin plan activo» with its button in the client's file.

The button of an empty state is as wide as the screen's content. A notification inside its open group stays under the group's words. The upload box is its dashed line alone.

## The five details

1. **Horario**: the days that are not chosen have the thin outline of «Registrar pago».
2. **Evaluación**: its day strip fades before the right border like the one of «Registrar pago». So does every day or filter strip that scrolls inside a card.
3. **El estudio**: «Cómo funciona el estudio» stands 24 px under «Tu primera clase», each with its own lines.
4. **Row arrows**: the visible arrow, not its transparent box, ends with the line in every row. The touch area stays the same.
5. **Scroll**: content fades under the fixed title. The boards already draw it, so this one changes the apps only.

## After the review (2026-12-22)

- **«Cancelar una clase» in Horario** goes below the Clases / Evaluaciones selector, never above it (owner's decision). The app already had it there. E-H02 and E-H02T change; the coordinator's boards were right.
- **The days of «Empieza»** in «Registrar pago» have the same outline as every other strip, #DABDB8, instead of the old #D8C9BB (17 boards).

## Untouched

Copy, order, type, colours, the rose cards, the tab bar, and day strips that are not inside a card (Reservar, the plan's «Fecha de inicio»), which run to the screen's edge.

## Cases that stay

- A list keeps its closing line over a tile, a notice, a button or a field: rule 4 is about two lines, or a line and a closed card that holds a block.
- C13g2 and C13v: «Cambias tu cita…» keeps its lower line over the days card, as approved in 344s.
- C24a: the grey bars of a loading text are shorter than the line, like the text they stand for.
- E-M01e: a payment with no class has a bare icon, centred where the other rows have a 40 px disc.

## How

`finishBlocks` in `docs/design/redesign/kit/bloques-344u.cjs`, run by `marca.cjs --convertir` after the 344s and 344t steps. `revisar-344u.cjs` measures the four rules on every board in a browser and lists the cases that stay with their reason. `revisar-1-7-0.cjs` accepts the new closed cards. Both give 0 failures on 1418 boards.
