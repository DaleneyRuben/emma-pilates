# Follow-up — App redesign, batch 6: the client app on a tablet

Targets: Client tablet `design/client/tablet/`: every board except the four reference boards of follow-up [296](./296-app-redesign-system-and-reference-boards.md) that stay as they are (`01T`, `02T`, `03T`, `18T`). 23 existing boards redrawn (including the reference `05T`, redone from the code) and 27 new ones added. The exact list with titles is in `docs/design/redesign-coverage/client-tablet.md`. It also re-exports 16 client phone boards of «Mis reservas» (`C05*`).

Written on 2026-11-29. Batch 6 of the redesign the owner approved as «option 3». The owner approved a sample of eight boards first (list with detail, form, payment, empty, error, sheet, grid, 300 + rest columns); the rest of the batch follows that sample. It draws every state of `docs/design/missing-boards-2026-11.md`, section «App de clientas en tablet» (CT-A-1 to CT-A-32).

## What changes

1. **Every tablet board shows the layout the code renders on a tablet.** List and detail side by side where the code uses `SplitPanels` (Reservar, Mis facturas); two equal columns (`TabletColumns`: Inicio, Pago, Detalle del plan, Mi plan, Mis evaluaciones, Invita a una amiga, Cerrar mi cuenta); a 300 pt column and the rest (Reprogramar, Evaluación nutricional); cards two to a row (`TabletGrid`: Mis reservas, Historial, Elige tu plan); a centred column where the code limits the width (Estado del pago 480, Confirma tu cita 520, Envíanos tu opinión and Editar perfil 560, Notificaciones 640); the sign-in and account-link screens as the code's tablet sheet under the logo. Where the code only stretches the phone layout, the board does too.
2. **Same words and sample data as the phone boards** of the same state; the main button ends the content inside the code's column; the header is the system title with the back control above it.
3. **`05T` Mis reservas** is redrawn from the code: the tabs sit in the title row and there is no «Reservar otra clase».
4. **Mis reservas on the phone.** The next booking's main card loses «Cancelas gratis hasta…», which `NextBookingHero` does not render (it is only on the class detail), and shows the free places as a label in its top row, as the code does.

## Decisions taken while drawing

Listed in `docs/design/redesign-coverage.md` under «Decisiones del lote 6».

## Unchanged

The tablet reference boards `01T`, `02T`, `03T` (except its class-type chips, now the phone's list) and `18T`; every other phone board; the system.
