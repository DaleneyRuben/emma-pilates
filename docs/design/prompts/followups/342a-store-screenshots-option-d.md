# Follow-up 342a: option D, with the studio as the hero

Written 2026-12-18 from the owner's look at [342](./342-store-screenshots-options.md). The architect's renders barely show in 342:
- A has none;
- B uses only one;
- C washes them out behind the colour.

She wants an option where the studio is the hero. A, B and C stay on the canvas unchanged.

## Option D

- **Renders.** Every frame has a different render, full-bleed and clearly visible, cropped out of the presentation pages with no page labels or footers.
  - The only treatment is a soft dark gradient at the top, behind the headline, for legibility. There is no colour wash.
  - The renders' focus is set so no wall sign is cut mid-word.
- **Headlines.** Each frame keeps its 342 headline, in white Lora on the photo with a soft shadow.
- **Device.** The app sits on top in a smaller Rosa profundo device, about 58 % of the frame height, in the lower part of the frame.
  - It alternates right and left, so the room stays visible around it.
  - It shows the whole screen.
  - On the tablet, the tablet layout is shown.
- **Logo.** Frame 1 needs no logo card: the logo is the wall in the render.

| Frame | Render | Headline | Phone screen | Tablet screen |
| --- | --- | --- | --- | --- |
| D1 | Reception with the Emma logo wall (page 1) | «Reserva tu clase en segundos» | `C04` class detail | `04T` detail beside Reservar |
| D2 | Reformer room with the lit arches (page 14) | «Mat, Barre, Prenatal y 60+» | `C03` Reservar | `03T` |
| D3 | Reformer room, wide (page 13) | «Tu próxima clase, a la vista» | `C02` Inicio | `02T` |
| D4 | Barre area (page 16) | «Cancela y vuelve a tu plan» | `C05` Mis reservas | `05T` |
| D5 | Pilates Shop (page 15) | «Muévete junto a tus amigas» | `C16` Invita a una amiga | `16Ts` |

The phone boards are `D1-telefono` … `D5-telefono` (540 × 960), and the tablet boards are `D1-tablet` … `D5-tablet` (1032 × 1376).

## Kept from 342

All of 342's constraints still apply:
- no prices or launch discount;
- today's class types: Mat, Barre, Prenatal and 60+;
- only the app's Rosa Emma scale;
- phase 2 renders the chosen option at every store size.

Nothing under `design/` or `docs/store/` changes.
