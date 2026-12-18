# Follow-up 342k: four options for the client feature graphic and Apple header

Written 2026-12-18. This replaces [342j](./342j-client-feature-graphic-and-header.md). The owner first had the way reference apps make these graphics researched: none of the eight reference apps puts any text other than the logo on them, and Google's guidance is the name only. So no option has a slogan or a headline. This is the client app only. Each option is made in two sizes:

| Graphic | Size |
| --- | --- |
| Google Play feature graphic | 1024 × 500 |
| App Store product page header | 3840 × 1646, drawn at 1920 × 823 |

**Placement rules.** On iPhone, Apple shows only a centred band of the header, about 1290 × 830 of the 3840 × 1646, and lays the status bar and the back and share buttons over its top corners. So on Apple the logo stays inside that band, clear of its top corners, and nothing important sits in the top fifth or the corners. On Play, the logo stays inside the centred 924 × 400 safe area.

| Option | What it is |
| --- | --- |
| A · Instagram style | The reformer arches render (Brand Book p. 14) full-bleed under a soft blur: the room is still recognisable but reads cinematic. A warm dark veil sits over it: Plomo cálido at 30 % plus a warm brown at 12 %, so it is not cold grey. The Marfil logo is large and centred, solid Marfil with the inner circle in Rosa empolvado, as in H1-rosa. |
| B · Sharp photo, logo low | The same render with no blur. A soft warm gradient runs along the bottom only, and the Marfil logo sits in the lower middle, still inside the iPhone band. |
| C · Split with no slogan | 342j O1 without the line: Marfil ground, the colour logo in the left part, the arches render in a large circle bleeding off the right. On Apple the logo moves in to the left half of the iPhone band, so the iPhone shows it whole with the curve of the render beside it. |
| D · Logo only | Marfil ground with the colour logo large and centred. One soft Rosa empolvado circle bleeds off the bottom right corner. The iPhone band does not reach the circle, so the iPhone shows the logo alone. |

**Rendering.** In A and B the render is zoomed 125 % and moved right, so the cut sign at its left edge leaves the frame.

**The iPhone simulation.** Each option comes with a simulated iPhone view of the Apple header: the centred 1290 × 830 band, with grey placeholder circles for the back and share buttons.

**Render resolution.** The render is only 2000 px wide. On the 3840 px Apple header it is enlarged about 2.4 ×. That is invisible in A, which is blurred, but B looks slightly soft on a real iPhone. If B is picked, it needs the render at full resolution from the studio.

## Store page mock-ups (owner add-on)

For each option there is a mock-up of each store page, so the owner sees the graphics in place. These are pictures for the decision only, not store assets.

- **App Store, iPhone:** the page is 1290 × 2796, drawn at 430 × 932. From the top:
  - the iPhone band of the header, with the status bar and the back and share buttons over it;
  - the real client icon (`apps/client-mobile/assets/store-icon-512.png`), «Emma Pilates», the subtitle «Reserva tus clases de Pilates» from `docs/store/app-store.md`, and the «Obtener» button;
  - a neutral information row: «Nueva» (no rating numbers), «Salud y forma física», «ES»;
  - the approved 342i phone frames 1–3, the third cut at the right edge, as the App Store shows them.
- **Google Play, phone:** the page is 1080 × 2400, drawn at 412 × 915. From the top:
  - the feature graphic;
  - the icon and «Emma Pilates»;
  - a neutral row: «Nueva», «Salud y bienestar», «Español»;
  - «Instalar»;
  - the 342i frames 1–3;
  - the short description from `docs/store/play-listings.md`.
- **What is left out:**
  - No age rating, because none is set yet.
  - No developer line, because on both stores the seller is the owner's legal name, not the studio's.
  - Play only shows the feature graphic on top of the page in some places (with a promo video, and on featured surfaces), so that row is the best case.

Checked at full size and at 360 px (Play). The 24 boards (eight graphics, four iPhone views of the header, eight store page mock-ups) are on top of the 342c–342k canvas, and the 342j boards stay below them. Nothing under `design/` or `docs/store/` changes until the owner picks an option and the export is asked for.
