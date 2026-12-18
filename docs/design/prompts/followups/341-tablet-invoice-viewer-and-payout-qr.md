# Follow-up 341: invoice viewer and payout QR on tablets (AFT-044)

Written 2026-12-17 for backlog item AFT-044 (P3). AFT-014 (the invoice viewer) and AFT-015 (save and share the payout QR) were built without boards for iPad landscape or the Android tablet. The client app also had no tablet board for the viewer at all.

Nothing changes in behaviour or copy. These are the missing device twins of approved boards.

## Boards

| Screen | Started from | New boards |
| --- | --- | --- |
| Staff · invoice viewer | `E-D29T-factura-visor` | `E-D29TH-factura-visor-horizontal` (1194 × 834), `E-D29T2-factura-visor-android` (834 × 1194) |
| Client · invoice viewer | `E-D29T` with `C17v`'s words: «Factura · 1 de 2» and «Descargar»; it closes to `17Tc` | `17Tv-factura-visor-del-pdf` (834 × 1194), `-horizontal` (1194 × 834), `-android` (800 × 1280) |
| Staff · payout QR | `E-D36T-qr-de-cobro-del-personal` | `E-D36TH-…-horizontal`, `E-D36T2-…-android` |
| Staff · QR saved to Photos | `E-D36fT-qr-guardado-en-fotos` | `E-D36fTH-…-horizontal`, `E-D36fT2-…-android` |

## Rules

- **Viewer in landscape.**
  - Each page fits the height entirely, at 450 × 636 px (A4).
  - The column keeps 560 px, so «Descargar» or «Cambiar archivo» stays in view without scrolling.
  - The second page comes into view on scroll.
- **Zoom.** Two-finger zoom works the same on iPhone, iPad and Android (AFT-014). It is a gesture, so the boards don't draw it.
- **QR screens.** They keep the approved split layout and buttons: «Guardar en fotos», «Compartir», and «Avisar un problema».
- **Notifications.** None are added. The «Guardado en Fotos.» notice is an on-screen notice and is already short (339b).

## Checks

- **`rediseno.cjs`.** On the boards drawn from `E-D36T`, the left panel's disabled «Adjunta el comprobante» is flagged. It comes from the approved `D31T`/`E-D36T` and is already listed as pre-existing in 339. Every other board has no findings.
- **Render.** Every board fits its frame, and in landscape the viewer's button is in view.
