# Follow-up 344f: larger reading text and a simpler tab bar

Targets: the 344 sample in `design/system/marca-344/`. The «Después» boards `despues-C02`, `despues-C03`, `despues-C04` and `despues-E-I01`, and the type scale on `SYS-marca`.

Written 2026-12-18. On top of [344e](./344e-brand-book-larger-hours.md), the owner approved three small improvements from a comparison with reference studio apps. Everything else stays exactly as 344e draws it.

## 1. Larger reading text

The type families and colours do not change. Only these sizes do:

- **Secondary text, 13 px to 14 px:**
  - the class meta in the Reservar list («Daniela Ortiz · 50 min»);
  - the plan subtitle («¡Llevas 1 clase esta semana!»);
  - the branch («Achumani») and «quedan 3 lugares» in the staff list.
  - Text that was already 14 px stays 14 px: «4/8 reservas», «7 lugares», and «Achumani · Daniela Ortiz» on the main card. `SYS-marca` now lists «Secundario · Fira Sans Regular 14».
- **Eyebrows, 12 px to 14 px.** These are the uppercase labels: «TU PRÓXIMA CLASE · LUN 30», «PRÓXIMA», «INSTRUCTORA · VIERNES 27 DE NOVIEMBRE» and «ESTA SEMANA · CLASES POR DÍA».
- **Tab labels, 12 px to 14 px.**
- **Body text, at least 15 px.** The class description on `C04` («Fortalece el centro y mejora la postura.») goes from 14 px to 15 px.
- **What keeps 12 px**, because growing it would change its shape:
  - the day chips (day name and class count) on `C03` and `E-I01`; at 14 px the staff day chips grow from 67 to 72 px;
  - the notification counts in their 20 px circle;
  - the filter chips («Todas», «Cadillac»…);
  - the tags «Llena», «1 lugar» and «En 3 días»;
  - the date pill on `C04`;
  - «de 36» inside the plan ring.
- **Detail rows on `C04` stay 14 px.** These are «Instructora», «Sucursal», «Lugares» and «Cancela y vuelve a tu plan hasta», each with its value. They are label and value pairs, so they count as secondary text. At 15 px, «Cancela y vuelve a tu plan hasta» would wrap and its row would grow from 38 to 60 px.

The effect: list rows grow 1 px, the main card grows 2–3 px, and nothing wraps or overflows.

On `E-I01`, the wider eyebrow pill «INSTRUCTORA · VIERNES 27 DE NOVIEMBRE» (302 px to 349 px) now ends close to the bell's «2» badge. They are 2 px apart and do not touch. This is accepted for the sample; the full conversion can shorten the label or move the badge.

## 2. A simpler tab bar

The coloured disc behind the active tab is removed. The active tab's icon and label are Rosa profundo `#93615D`, which is 5.0:1 on the bar. The other tabs stay Plomo cálido.

The active icon goes from 20 px, the size that fitted inside the disc, to 22 px like the others.

## 3. Booking confirmation: an implementation note only, not drawn

After «Reservar esta clase» succeeds, show a short, soft «¡Listo!» confirmation and a light haptic tap:

- the confirmation fades or scales in for about 300 ms, in the screen's palette;
- the haptic is a light impact on iOS and a short click on Android;
- the animation does not run when «Reducir movimiento» is on;
- it does not block the next step.

There is no board for it; it is built with the full conversion.

## Colour roles (unchanged from 344e)

The active tab is now Rosa profundo, like other selected things, and no longer uses a Palo de rosa disc. Palo de rosa stays on buttons and the plan ring's arc.
