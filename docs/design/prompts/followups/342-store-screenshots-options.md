# Follow-up 342: three options for the Emma Pilates store screenshots

Written 2026-12-18 at the owner's request. She finds the current store screenshots «muy apagadas». This is phase 1 only: three options on one canvas for her to choose from. Nothing is rendered for the stores, uploaded or changed in code until she picks one.

## Why the current set looks dull

The current set is `docs/store/graphics/play/phone/client/1-reservar.png` … `5-invita.png`, with the rules in [play-listings.md](../../../store/play-listings.md#graphics) and [app-store.md](../../../store/app-store.md).

- **Contrast.** A light app screen sits on a rosa 100 ground, so the two blur together at thumbnail size.
- **Scale.** The whole screen is shrunk into the frame, so nothing is readable.
- **Captions.** The labels read like a manual («Reservar», «Tu plan») instead of saying what she gets.
- **Class names.** The shots show the old classes, Mat Pilates and Reformer Pilates.

## What every option keeps

- **Headlines.** Short Spanish benefit headlines, under about 30 characters, in Lora on the brand's grounds. The tone follows the Brand Book (5.2): «tú», calm, and no promises of results.
- **Brand and colours.**
  - The brand is «Emma Pilates Studio», with no tagline.
  - Only the five Rosa Emma colours and white are used, in soft gradients and never stripes.
- **No prices.** No image shows a price or the launch discount.
- **App crops.** The crops are captures of approved client boards, with today's class types: Mat, Barre, Prenatal and 60+.
  - Each figure follows the app's rule (`classThumbnail`): the cobra for Mat, and the side stretch for every other type.
  - The crops zoom into the part that matters instead of shrinking the whole screen.
- **Renders.** The studio renders are the architect's (`renders-arquitecta`, pages 1, 13, 14 and 16), cropped out of the presentation pages. The owner is asking for written permission before anything is published.
- **Story.** Each frame shows something new:
  1. booking;
  2. the class types;
  3. the next class on Inicio;
  4. cancelling back to the plan;
  5. inviting a friend.

  Option B's first frame is the studio itself.

## The options

| Option | Ground | Frame 1 | Frames 2–5 |
| --- | --- | --- | --- |
| A | Rosa profundo with a soft Palo de rosa glow, white Lora headlines | «Reserva tu clase en segundos» | App crops in large white-edged cards, no device |
| B | The reformer room (render 14) full-bleed for frame 1, then Rubor | The render with the logo on a Crema card and «Tu espacio de calma en La Paz» | A Rosa profundo device on Rubor with Rosa profundo headlines |
| C | Alternating: Rosa profundo frames 1, 3 and 5 with a render behind the device (reception with the logo wall, the reformer room, the Barre area); Crema frames 2 and 4 | «Reserva tu clase en segundos» over the reception | White device on the dark frames, Rosa profundo device on the light ones |

The headlines are:
- «Reserva tu clase en segundos»;
- «Mat, Barre, Prenatal y 60+»;
- «Tu próxima clase, a la vista»;
- «Cancela y vuelve a tu plan»;
- «Muévete junto a tus amigas»;
- in option B, «Tu espacio de calma en La Paz».

## Boards

Each option has 10 boards: `A1-telefono` … `A5-telefono` and `A1-tablet` … `A5-tablet` (the same for B and C).

- **Phone** boards are 540 × 960, half of Play's 1080 × 1920.
- **Tablet** boards are 1032 × 1376, half of the iPad 13 size of 2064 × 2752. On the tablet the device is drawn larger and runs off the right edge, so the tablet layout stays readable.

When the owner picks one, phase 2 renders it at every store size with `scripts/store-graphics`:
- Play: phone 1080 × 1920, tablet 1440 × 2560;
- Apple: iPhone 1206 × 2622 and 1320 × 2868, iPad 2064 × 2752.

The taller frames get more ground under the device. Phase 2 also updates `copy.mjs` and `templates.mjs`, and recaptures the screens with the current class types.

## Notes for the owner

- **Palette.** The Brand Book's palette (Plomo cálido, Palo de rosa, Rosa empolvado, Arena, Marfil) differs from the app's Rosa Emma scale. The options use the app's scale, as the screenshots show the app. The Brand Book also asks to avoid extreme contrast: Rosa profundo with white is the strongest pairing used.
- **Logo.** We have only the main logo in colour (`brand/logo-principal.png`), so in option B it sits on a Crema card. With the Brand Book's lettering for dark grounds, it could sit straight on the photo.

## Not changed

No screen of the app, nothing under `design/`, nothing in `scripts/store-graphics`, and no file in `docs/store/graphics/`.
