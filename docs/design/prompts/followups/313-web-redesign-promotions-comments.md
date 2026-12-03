# Follow-up — Web redesign, batch 14: Promociones and Comentarios

Targets: Admin web `design/web/`: every `RW-promos*`, `RW-campana*`, `RW-referidos*` and `RW-comentarios*` board, redrawn in option 3 at laptop size with a phone twin (`…-cel`), and new boards for every state of those pages in `docs/design/missing-boards-2026-11.md` (W-A-106 to W-A-123, W-A-126) and `docs/design/web-inventory-2026-12.md` (W-G-31 to W-G-37). The phone twins replace `RW-promos-420`, `RW-promos-panel-420`, `RW-campana-420`, `RW-campana-panel-420`, `RW-referidos-420` and `RW-comentarios-420`. The exact list is in `docs/design/redesign-coverage/web.md`.

Written on 2026-12-02, after [311](./311-web-redesign-schedule.md), with the same kit and the owner's decisions of 2026-12-02 (one solid button: «Nueva promoción» and «Nueva campaña» turn to outline while their form is open).

## What changes

1. **Carrusel**: the promotions as cards in carousel order with the drag handle, the position, a 16:9 thumbnail (or «Sin imagen»), dates and the state label (Activa, Borrador, Programada, Finalizada). Dragging lifts the card with the drop line; taken with the keyboard the handle is pressed and the others sink. The editor opens beside the list (its own screen on the phone): image with the crop note, title, description, dates, the range note, then save, publish or unpublish, and delete in Destructivo.
2. **Clases de campaña** (Administrator only): the campaigns as rows; a new campaign opens as a side panel with the classes stepper, the recipients and the total, then a confirmation.
3. **Referidos**: rows with who referred whom and the reward label («Sumada el …» or «Se suma con su próximo plan»).
4. **Comentarios**: the three counts, the status and app filters, comments as rows (day-to-day page, owner's decision 3) with the comment beside them: the text, its data, the state selector and the internal note.
5. **Coordinator**: Carrusel and Referidos without «Clases de campaña»; Comentarios as for the Administrator.

## Known code bug drawn as it is

«Nueva campaña» with a name over 80 characters shows zod's English message (`RW-campana-nombre-largo`, W-G-36). The board shows what the code shows today so the fix is visible; it is recorded for when the web is programmed.

## Unchanged

Every other web board; the apps; the system.
