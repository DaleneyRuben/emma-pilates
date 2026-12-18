# Follow-up 343: Emma Pilates Staff store graphics in the Brand Book look

Written 2026-12-18, after the client graphics of [342i](./342i-store-screenshots-polish.md) and [342p](./342p-client-graphics-descriptor-clear.md) shipped. Phase 1 is boards on the 342c–343 canvas only. Nothing is exported, and no PR is opened until the owner approves.

The staff app gets the same approved system as the client app, from the existing staff captures (`docs/store/graphics/raw/staff/`, real 1.5.0 screens).

**Screenshots** follow 342i: Marfil ground, Oranienbaum headlines in Plomo cálido over a Palo de rosa rule, an architect render in a soft circle, a black device and one lifted callout. There are five phone frames (540 × 960) and five tablet frames (1032 × 1376):

| Frame | Capture | Headline | Callout | Render |
| --- | --- | --- | --- | --- |
| 1 | Agenda | Tu agenda del día, clara | the next class | reception at an angle (p.10) |
| 2 | Asistentes | Marca asistencia en un toque | the attendee rows with Asistió and Faltó | the reformer room (p.13) |
| 3 | Buscar | Encuentra a cualquier clienta | the search field | the lockers (p.12) |
| 4 | Clienta | Su plan y sus clases, a la vista | the class pack | the lockers and shop (p.11) |
| 5 | Código | Suma clientas con tu código | the code card | reception from the front (p.9) |

- **Frame 1** also carries the colour logo and the sub-line «Para instructoras y recepción de Emma Pilates Studio».
- **Headline 5** says «Suma clientas con tu código», not «Invita con tu código», because the screen explains that whoever signs up with the code becomes your client.
- **Renders** are from the presentation PDF, upscaled with Lanczos and a light unsharp mask.
  - Four of them (p.9–12) are not in the client set.
  - Frame 2 uses the wide reformer room (p.13), which the client set also uses, though in a different crop.
  - Each crop avoids the wall signs and the studio's own wall logo.
- **Captures:**
  - The iPhone captures (402 × 874 pt) keep their own 9:41 status bar.
  - The iPad captures (834 × 1210 pt) have an English status bar («9:41 AM Fri 11 Dec»), scrolled out of the frame.
- **No prices** appear in any frame.

**Feature graphic and App Store header** follow 342p, in two options:

| Option | Render | Logo |
| --- | --- | --- |
| S-A | the Barre room: barres, mirror and floor, under a deeper warm shade (the room's walls are paler than the reformer room's) | the 342p logo and «PILATES STUDIO», unchanged |
| S-B | the same reformer close-up as the client | the 342p logo, with «EQUIPO» under it in Fira Sans Medium, the same size as «PILATES STUDIO», with wide tracking |

**Page mock-ups.** Each option has an App Store and a Google Play page mock-up with:
- the approved S4 icon (`apps/staff-mobile/assets/store-icon-512.png`)
- the name «Emma Pilates Staff»
- the Play short description
- staff frames 1–3

The staff app has no App Store listing (it goes out ad hoc, REL-017), so the App Store subtitle in that mock-up is a placeholder: «La app del equipo del estudio».

A comparison sheet shows both options with their 2 × logo insets.

The boards are on top of the canvas. Nothing under `design/` or `docs/store/` changes until the owner approves and the export is asked for.
