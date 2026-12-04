# Follow-up — A remote image holds its box with a skeleton while it loads

Targets:

- `design/client/phone/`: a new `C17c10-factura-foto-cargando`, next to `C17c4`, and its place in `canvas.json`.
- `design/staff/phone/`: `E-D04d` (Revisar pago · cargando el comprobante) and `E-D04` (the loaded receipt's box).

Written on 2026-12-04. The owner picked option A of the proposal «Propuesta · imagen cargando» (boards `A-esqueleto` and `SA-staff-esqueleto`).

## Why

The invoice photo on «Factura» (client) and the payment receipt on «Revisar pago» (staff) arrive a second or two after the screen. Until then:

- the invoice's preview card collapses to a thin strip;
- the receipt shows a 120 pt bone that is shorter than the image, so the screen jumps when the image arrives.

This follows the owner's standing «skeleton loading» decision: a placeholder that keeps the shape of what is coming.

## The change

One piece, the same in both apps:

1. **The box has its final size from the first frame**, so nothing under it moves when the image arrives:
   - The invoice photo keeps `C17c4`'s 150 × 200 box, with a radius of 10 and a 1 px rosa 200 rule, centred in the preview card.
   - The receipt's box is 320 pt tall and spans the Comprobante card, with a radius of 14, on crema with a 1 px rosa 200 rule. The receipt sits whole inside it («contain»), at any shape. In `E-D04` the box grows from 188 to 320 pt, with the receipt centred in it as today.
2. **While it loads**, a rosa 100 `#F9E7DF` skeleton fills the box, with a soft light (`#FFFBFB`, 0 → 75 % → 0, 200 pt wide) sweeping across it every 1.3 s. With Reduce Motion the skeleton stays still, with no light. A screen reader hears «Cargando: …» and the image's name.
3. **Once drawn**, the image fades in over the skeleton in 200 ms (at once with Reduce Motion).
4. **If it fails**, the box gives way to the existing load-failure block, with «Reintentar» (`C17c6`, `E-D04` error), as today.

The boards:

- `C17c10 · Factura subida como foto · cargando`: `C17c4` with the skeleton and its light in the photo's box, and no camera glyph.
- `E-D04d`: the 120 pt bone and «Cargando el comprobante…» line become the 320 pt box with the skeleton and its light. «Confirmar pago» stays dashed (disabled) until the receipt is in, as today.
- `E-D04`: the receipt's box is 320 pt tall.

## Unchanged

- Every other part of these boards: copy, cards, buttons and order.
- The promotion card and its viewer, the QR boxes (already a fixed size) and the receipt thumbnails.
- The tablet boards (`17Tc`, `E-D04T`), which get the same piece in the app without a board of their own.
