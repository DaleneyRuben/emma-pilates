# Follow-up 338a: «Muy pronto» in three options

Written 2026-12-17 for a new canvas, «Follow-up 338a · Muy pronto en 3 opciones (clienta)». Design only: no app code until the owner picks an option.

**This replaces 338.** The owner rejected the 338 boards: «no me gustan los diseños, que vuelva a diseñar entre 3 opciones por favor que sean coherentes con lo que tenemos en las apps». From here on, read this follow-up instead of 338. The 338 canvas stays as it is (no deletes until the PR merges).

Targets, for each option `O1`, `O2`, `O3`: new client boards `C08m` (Elige tu plan with no visible Plan), `C08m2` (the same after «Avísame»), `C02m` (Inicio), `C02m2` (Inicio after «Avísame»), `C12v` (Mi plan) and `C03s` (Reservar with an empty schedule), and their tablet twins `08Tm`, `08Tm2`, `02Tm`, `02Tm2`, `12Tv`, `03Ts` as iPad portrait (834 × 1194), iPad landscape (`…-horizontal`, 1194 × 834) and Android tablet (`…-android`, 800 × 1280). On the canvas each file name starts with its option (`O1-C08m-elige-tu-plan`). Only the chosen option is exported, without the prefix. No existing board changes.

## The rule for all three

Every board is built only from screens the live app already has. There are no new components. The trigger is the same as in 338: **the studio has no visible Plan**. When a Plan is visible again, every screen goes back to its current board (`C08c`, `C02b`, `C12a`, `C03`).

The common pieces:

- **Inicio:** the header, greeting, tab bar and «Accesos rápidos» rows of `C02b`, at the 720 px column of `02Tb` on every tablet.
- **Titled screens:** the header with the way back of `C08x2`, `C12a` and `C29`, in the same 720 px column on tablet.
- **Reservar:** the fixed line «Sucursal: Achumani» of `C03i` and the day strip of `C03c` with no class dots and no type filters. On tablet it uses the list-and-detail split of `03Tc`: the strip and the option's button sit in the 392 px left panel, and the right panel holds the «Elige una clase» card (64 px disc with the calendar icon) reading «El horario llega muy pronto.».
- **Address:** «Av. García Lanza esquina calle 9, edificio Dcoral», the production branch.
- **After «Avísame»:** the button becomes the neutral notice of `C04e` with the check icon: «Listo. Te avisaremos con una notificación.» Nothing else on the screen repeats it. On Inicio the button goes away and the main card's label says «Te avisaremos».
- **One solid button per screen** (335). Secondary actions are outlined, never underlined links (337d). No disabled button.

## Opción 1 · Lo mínimo

Each screen shows the empty state it already has (the side stretch in its white disc and one Lora line). The solid «Avísame cuando abra la preventa» goes where that state's button is.

- **Elige tu plan:** the `C08x2` layout with «Muy pronto abrimos la preventa de planes.» and the solid «Avísame…».
- **Inicio:** the `C02b` main card reads «Muy pronto abrimos en Achumani» with the white label «Preventa de planes». The solid «Avísame…» sits under the card. «Accesos rápidos» shows «El estudio» and «Cómo funciona el estudio».
- **Mi plan:** the `C12a` card with «Los planes llegan muy pronto.» and the solid «Avísame…».
- **Reservar:** «El horario llega muy pronto.» and the outlined «Ver el estudio» (to `C29`). «Avísame» stays on Elige tu plan, Inicio and Mi plan.

## Opción 2 · Bienvenida

«Elige tu plan» becomes a welcome page with the look of `C27`: the system header with the way back «Inicio» and the title «Muy pronto abrimos Emma Pilates Studio», then «Esto es lo que vas a encontrar:» and the `C27` list with three rows:

- «Reformer, Cadillac y Mat»: «Clases en grupos pequeños.»
- «Nutricionista»: «Evaluación nutricional en el estudio.»
- «Achumani»: the address.

On phone the solid «Avísame…» sits at the foot, where `C27` has «Empezar». On tablet it sits right under the list, so it does not float far below it.

- **Inicio:** the `C02b` main card has the label «Muy pronto», the title «Abrimos Emma Pilates Studio» and the white link «Ver lo que viene ›» to the welcome page. The solid «Avísame…» sits under the card. «Accesos rápidos» is as in Opción 1.
- **Mi plan and Reservar:** the empty state of Opción 1 with the outlined «Ver lo que viene» (to the welcome page) in place of «Avísame».

## Opción 3 · El estudio

The `C29` page leads. The reason is one neutral line, the info notice of `C04e`: «Muy pronto abrimos la preventa de planes.» The solid «Avísame…» goes under it. After «Avísame» the notice and the button are replaced by the single check notice.

- **Elige tu plan:** the notice, «Avísame…», «El estudio» with the `C29` branch card, «Tu primera clase» (the three `C29` tips) and the «Cómo funciona el estudio» row. The branch card's «Cómo llegar» and «Escríbenos por WhatsApp» are both outlined here, because «Avísame» is the solid one. On iPad landscape the page has two columns: the notice, button and branch card on the left; the tips and the row on the right.
- **Inicio:** the `C02b` main card shows the studio: label «El estudio», title «Achumani», the address and the white link «Cómo llegar ›». Under it, the notice and the solid «Avísame…». «Accesos rápidos» shows «Escríbenos por WhatsApp» and «Cómo funciona el estudio».
- **Mi plan and Reservar:** the empty state of Opción 1 (disc and Lora line: «Los planes llegan muy pronto.», «El horario llega muy pronto.») with the outlined «Ver el estudio».

## Checks

All 72 boards pass `design/system/revisor/rediseno.cjs` at their device sizes, and none overflows its canvas size. An independent audit found six problems in the first build (a centred after-notice, the missing branch line, an empty tablet Reservar panel, near-blank Opción 3 Mi plan and Reservar, only two first-class tips, and «Muy pronto» twice on Opción 1 Inicio); all six are fixed on the canvas.

## Still open for the owner

- Which option.
- The exact welcome copy, and whether the word «preventa» works for her.
- Whether «Avísame» should also collect a WhatsApp number. It needs the backend to store the interest and send a push when a Plan becomes visible; that backend is not part of this follow-up.
