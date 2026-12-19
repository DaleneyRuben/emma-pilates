# Follow-up 344i: «Alternativa pulida» for release 1.7.0, visual only

Targets: the 344 sample in `design/system/marca-344/`. Only the `pulida-C03` board changes, plus the canvas columns.

Written 2026-12-18. The owner's decision: release 1.7.0 changes only how the apps look: colours, type, sizes, flat lists and the tab bar. Changes to how they behave go to a later release. So the «Alternativa pulida» of [344h](./344h-brand-book-alternative-polished.md) loses its one behaviour change, and everything else stays exactly as 344h draws it.

## C03 (Reservar): today's rows in the new style

- The per-row «Reservar» button is removed.
- Each row shows today's content and behaviour again:
  - on the right, «7 lugares ›» with its chevron;
  - the «1 lugar» tag in Rosa profundo with white text;
  - the «Llena» tag;
  - the meta line back to «Daniela Ortiz · 50 min».
- The rows keep the new style: flat, with thin `#EFE1DD` dividers, 12 px vertical padding, and 344f's type sizes (22 px Crimson hours, 14 px meta).
- Tapping a row opens Detalle de clase, as today.

`C01h`, `C02`, `C04` and `E-I01` are unchanged from 344h.

## The system board

`SYS-marca` loses its sample of the outlined per-row «Reservar» button, so it documents 1.7.0 exactly (owner, 2026-12-18). Everything else on it is unchanged from 344h.

## Deferred to the next release

These remain written down and are not part of 1.7.0:

- **The per-row «Reservar» button and one-tap booking** ([344g](./344g-brand-book-competitive-alternative.md) item 6). Its board stays in git history as `design/system/marca-344/pulida-C03.dc.html` at commit `a715a1985`, marked «next release».
- **«Reservada ✓» and the 5-second «Deshacer» toast** (344g's implementation note).
- **The «¡Listo!» confirmation animation** ([344f](./344f-brand-book-readable-text-plain-tabs.md) item 3).
- **The light haptic on booking** (344f item 3).

## Canvas

- Each of the five screens has two columns: **Antes | Alternativa pulida (1.7.0)**.
- The plain «Alternativa» column is removed from the canvas and the export. Its `alternativa-…` boards remain in git history.
