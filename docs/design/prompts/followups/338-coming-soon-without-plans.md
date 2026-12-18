# Follow-up 338: «Muy pronto» while the studio has no visible Plans

Written 2026-12-17 for a new canvas, «Follow-up 338 · Muy pronto (clienta)». Design only: no app code until the owner approves.

Targets: new client boards `C08m`, `C08m2`, `C02m`, `C02m2`, `C12v`, `C03s` in `design/client/phone/`, and their tablet twins `08Tm`, `08Tm2`, `02Tm`, `02Tm2`, `12Tv`, `03Ts` in `design/client/tablet/`, each as iPad portrait (834 × 1194), iPad landscape (`…-horizontal`, 1194 × 834) and Android tablet (`…-android`, 800 × 1280). No existing board changes.

## Why

The owner releases the store apps before the studio opens. She has no opening date, no instructors and no schedule yet, and she will hide all eight Plans so nobody can buy. Today that case shows a bare «Por ahora no hay planes disponibles.» (`C08x2`), and Inicio, Mi plan and Reservar look empty or broken. She asked for a page that builds expectation while there are no Plans.

The trigger is one fact: **the studio has no visible Plan**. When at least one Plan is visible again, every screen goes back to its current boards (`C08c`, `C02b`, `C12a`, `C03`).

## The «Muy pronto» screen (`C08m`, replaces `C08x2` while no Plan is visible)

Top to bottom, on the ground of `C08x2` (no tab bar, back control «Inicio»):

1. **Header:** the back control «Inicio» and the page title «Elige tu plan» (the screen keeps its name, as Mi plan and Reservar do).
2. **Main card** (`tarjeta-principal` of `C02b`, the white side stretch on the right): «Muy pronto abrimos Emma Pilates Studio», then one line «Estamos preparando los planes y el horario.» No label above the title, and no empty row at its foot: the card ends 20 px under the line. «Achumani» is said once, in «El estudio».
3. **The screen's one solid button**, with the bell icon: «Avísame cuando abra la preventa».
4. **«Lo que vas a encontrar»** (`titulo-lista` section header) over one list card with five rows: «Reformer Pilates», «Cadillac» and «Mat Pilates» with the class thumbnails of the class rows; «Grupos pequeños» («Pocas personas en cada clase») and «Nutricionista» («Evaluación nutricional en el estudio») with an icon in the same 48 px disc.
5. **«El estudio»**: the branch card of `C29` (`branch-card.tsx`): «Achumani», «Av. García Lanza esquina calle 9, edificio Dcoral», then «Cómo llegar» and «Escríbenos por WhatsApp». Both are **outlined** here, because «Avísame…» is the screen's one solid button (335).

**After «Avísame» (`C08m2`):** the button is replaced by the neutral notice of `C04e` with the check icon: «Te avisaremos cuando abra la preventa.» Nothing else moves.

**Tablet (`08Tm`, `08Tm2`):** the header across the top, then two equal columns with a 24 px gap: on the left the main card, «Avísame» (or the notice) and «El estudio»; on the right «Lo que vas a encontrar». The same layout in portrait, landscape and Android. In portrait and Android the card's text column is 190 px wide so it stays clear of the illustration (rule 13).

## Inicio (`C02m`, `C02m2`)

Inicio keeps its header, greeting and tab bar. The plan card of `C02b` («Elige tu plan y empieza a moverte», «Desde Bs 560», «Comprar un plan») is replaced by:

- the main card with the label «Muy pronto» (its gradient starts lower, as on `02Tb`, so the 12 px white label keeps AA contrast), the title «Abrimos Emma Pilates Studio en Achumani» and the white link «Ver lo que viene ›», which opens `C08m`;
- under it, the solid «Avísame cuando abra la preventa».

**After «Avísame» (`C02m2`):** the solid button goes away and the card shows the white label «Te avisaremos» on the left of «Ver lo que viene ›».

«Accesos rápidos» drops «Reservar una clase» and «Evaluación nutricional» (there is nothing to book yet) and shows «El estudio» («Cómo llegar», opens `C29`) and «Cómo funciona el estudio» (opens `C28`).

Tablet: portrait and Android keep the 720 px centred column of `02Tb`; landscape puts the card and button on the left and «Accesos rápidos» on the right, in two equal columns.

## Mi plan (`C12v`) and Reservar (`C03s`)

These are empty screens, not blocked actions, so they keep the empty-state look of `C12a` and `C03c` (illustration and a Lora line), not the small notice of Option A. They follow Option A's spirit: one line, at most one outlined next step, no disabled button.

- **Mi plan:** the tab bar marks «Inicio», as on `C12a`. The empty card of `C12a` with the line «Los planes llegan muy pronto.» and the outlined «Ver lo que viene» (opens `C08m`) in place of the solid «Comprar un plan».
- **Reservar:** the header «Reservar» and the day strip with no class dots; no branch picker (one branch, as on `C03i`) and no type filters (there are no classes to filter). Under the strip, the empty state of `C03c` with «El horario llega muy pronto.» and the outlined «Ver lo que viene».
- **Reservar on tablet (`03Ts`):** the list-and-detail split of `03Tc`: the day strip and, under it, the empty state in the 392 px left panel, as `03Tc` places «Este día no hay clases». The right panel stays empty: there is no class to choose.

## Copy

| Where | Copy |
|---|---|
| `C08m` title | Elige tu plan |
| Main card on `C08m` | Muy pronto abrimos Emma Pilates Studio |
| Main card on Inicio | Abrimos Emma Pilates Studio en Achumani (label «Muy pronto») |
| Main card line (`C08m` only) | Estamos preparando los planes y el horario. |
| Solid button | Avísame cuando abra la preventa |
| Confirmed notice | Te avisaremos cuando abra la preventa. |
| Inicio label after «Avísame» | Te avisaremos |
| Link and outlined button | Ver lo que viene |
| Mi plan | Los planes llegan muy pronto. |
| Reservar | El horario llega muy pronto. |

## Keep

- The brand «Emma Pilates Studio» with no tagline; the Rosa Emma palette only; no stripes; no underlined links.
- The address is the production branch's: «Av. García Lanza esquina calle 9, edificio Dcoral». From here on read it instead of the sample address on `C29` and `29T` («…N.º 80, frente a Farmacorp»).
- «Avísame» needs the backend to store the interest and send a push when a Plan becomes visible. That backend is not part of this follow-up.
