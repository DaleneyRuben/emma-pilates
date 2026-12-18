# Follow-up 341a: the invoice viewer on a light background

Written 2026-12-17 from the owner's look at [341](./341-tablet-invoice-viewer-and-payout-qr.md). On a tablet, the viewer's Rosa profundo backdrop (`#93615D`) shows as a huge brownish area. Her decision: «Fondo claro para phone y tablet».

## What changes

| Part | Before | After |
| --- | --- | --- |
| Backdrop | Rosa profundo `#93615D` | The screens' background: `background` = `rosa[50]` `#FEF6F2` in `packages/mobile-core/src/ui/tokens.ts`, with the same corner glow as `E-D27` |
| PDF page | White, Rubor border | White, with the cards' Rosa arcilla `#CDA697` border and the cards' soft shadow `0 4px 14px -8px rgba(147,97,93,.35)` |
| ✕ and page counter («factura-131.pdf · 1 de 2», «Factura · 1 de 2») | White | Rosa profundo |
| «Cambiar archivo» (staff) and «Descargar» (client) | White button | The approved primary button: Rosa profundo, with white text |

Copy, links and layout do not change, including 341's landscape fit.

## Boards

| App | Phone | Tablet |
| --- | --- | --- |
| Staff | `E-D29`, `E-D29a` (no pages) | `E-D29T-factura-visor`, plus 341's `E-D29TH-…-horizontal` and `E-D29T2-…-android` |
| Client | `C17v-factura-visor-del-pdf` | 341's `17Tv-factura-visor-del-pdf`, `-horizontal` and `-android` |

On export, these replace the dark versions under the same file names.

## Not changed

- **Payout QR.** The QR screens (`E-D36` to `E-D36f`, `E-D36T`, `E-D36fT` and their 341 twins) already use the light background.
- **Enlarged photos.** `E-D21b` (invoice photo), `E-D04g` (payment receipt) and `E-M01i` (receipt in Mis pagos) also open full screen on Rosa profundo. They show a photo, not a PDF. They are left for the owner to decide (see below).

## Open for the owner

1. Should the enlarged photos (`E-D21b`, `E-D04g`, `E-M01i`) take the same light background, so every full-screen viewer looks the same?

## Checks

- **`rediseno.cjs`.** No findings on any of the 9 boards.
- **Independent audit.** No colour or contrast problems:
  - ✕ and counter 4.79:1; under the corner glow on the phone, 4.49–4.57:1, a thin margin.
  - Button 4.98:1.
  - `E-D29a`'s error text 5.71:1.
  - Fixed: on the 800 px Android tablet the 560 px page was wider than the button; the column now fits it.
  - Fixed: in landscape the button was wider than the page; the column is now 450 px.
  - Pre-existing: `E-D29a`'s error text is `#A04640`, outside the five colours; the second page is cut by a hard edge above the button.
