# Follow-up 346: «Pausa» instead of «Congelamiento»

Targets: the 200 boards of `design/client/`, `design/staff/` and `design/web/` that named a freeze, and the paused plan card of `design/system/catalogo-1-7-0/`.

Written 2026-12-22. The owner decided that day that «Congelamiento» becomes «Pausa» in release 1.7.0. The health pause of the same release is a separate step and is not drawn here.

**Approved by the owner on 2026-12-22**, with the icon (point B) and the new words for an observed payment (point A). The complete list of texts for the code is `pausa-textos.md`, in the shared notes of the 1.7.0 sessions.

## What changes

Only the words people read, including the labels a screen reader says and the titles of the boards.

| Before | Now |
|---|---|
| Congelar plan | Pausar plan |
| Congelamiento, Congelamientos | Pausa, Pausas |
| Congelado, Plan congelado | En pausa, Plan en pausa |
| Congelado hasta el dom 29 nov | En pausa hasta el dom 29 nov |
| Pedir otro congelamiento | Pedir otra pausa |
| Pide congelar del lun 14 al dom 20 dic | Pide pausar del lun 14 al dom 20 dic |
| Ya usó su congelamiento | Ya usó su pausa |
| Tu plan está congelado en esa fecha. | Tu plan está en pausa ese día. |
| Congelable (label in a sample promotion) | Se puede pausar |

Words that agreed with «congelamiento» change too, because «pausa» is feminine: «Aprobado» → «Aprobada», «No aprobado» → «No aprobada», «Decididos» → «Decididas», «Pedidos desde la app» → «Pedidas desde la app», «Recházalo y pide uno» → «Recházala y pide una».

## What stays

- Rules, behaviour and layout.
- The names of the board files, which still say `congelar`, `congelado` or `congelamiento`, so links and the coverage tables keep working.
- Code names, API codes, routes and the database: `freeze`.
- `design/system/marca-344/`, which is the history of an earlier approval.

## How the boards are made

- Apps: `kit/pausa.cjs` changes the words when `kit/marca.cjs` writes each board. It touches text and spoken labels, never links, and stops with an error if «congel» is left in a text.
- Web: the words changed in the board sources `boards/web/{00-piezas,06-marco,10-inicio,30-clientas}.cjs`.
- Catalogue: `kit/catalogo-1-7-0.cjs`. Only the paused plan card and its image were exported again.

## Checks

- Before the change, the generators drew the same boards that `design/` holds, byte for byte.
- After it, 200 boards differ, and only in texts, titles and spoken labels.
- Layout of the 200 boards measured before and after: 7 get one line shorter, none overflows.
- `kit/revisar-1-7-0.cjs` on the 107 app boards: 0 faults.
- An independent reader went through every text pair and the boards that name a pause: no old word and no wrong gender left. The two faults it found, a promotion label and a board title, are fixed.
- No «congel» left in the texts of `design/`, apart from the history folder and the board path quoted in the catalogue.

## Sizes

Phone, tablet and web, computer and phone, all changed. The landscape and Android tablet boards that exist name a freeze only inside a sample promotion picture, and there it changed too. The other landscape and Android screens use the same texts. No board was added.

## An observed payment is not a pause

A plan held because the money did not arrive also said «en pausa», but its days keep running. The state works as before; the words change in C02n, C02n2, C04p, C12s, C19j and E-D06d, and in the Perfil label, which has no board of its own.

| Before | Now |
|---|---|
| Tu plan está en pausa | Tienes un pago por regularizar |
| Tu plan sigue en pausa hasta que el estudio lo confirme. | Podrás reservar cuando el estudio lo confirme. |
| En pausa (label in Perfil) | Pago por regularizar |
| En pausa (label in Mi plan, C12s) | no label |
| Tu plan {plan} quedó en pausa. | Regulariza el pago de tu plan {plan} para reservar. |
| El plan de {name} queda en pausa. | {Name} no podrá reservar hasta regularizar su pago. |

## The icon

Two bars in a circle replace the snowflake everywhere, and the sun of «Mi plan» in the client app, at the size and line weight each place already had. Web: `CirclePause` of `lucide-react`. Apps: a new glyph `circlePause`, `<Circle cx={12} cy={12} r={8.5} />` with `<Path d="M10 9v6M14 9v6" />`, because their own set has no pause in a circle. The sun stays in «90 días desde la fecha de inicio» and in the days off, and the lock stays on the blocked days of Reservar. 62 boards changed for the icon and the payment.

## The last sentences (approved by the owner, 2026-12-22)

| Board | Before | Now |
|---|---|---|
| `RW-clientas-ficha-congelado` | En pausa, three days before it starts | Activa until the first day, with the dates below |
| E-D11c (new) | {Name} podrá pedir otra pausa. | Not shown with the reason «Ya usó su pausa». The other reasons keep it (E-D11, E-D11a, E-D11b) |
| C12f | Pedir otra pausa | Volver a pedir una pausa |
| E-D09a | Ya empezó: recházala y pide una desde mañana. | Ya empezó: recházala y dile que pida otra desde mañana. |
| `RW-clientas-revisar-congelamiento-error` | Recházala y pide una desde mañana. | Recházala y dile que pida otra desde mañana. |
| E-R06a | Tu plan está en pausa hasta el sáb 5 dic. | Su plan está en pausa hasta el sáb 5 dic. |

- **C12s has no label in its card.** «Trimestral 36 clases» needs 214 of the 318 points of the card on a 390 phone, and «Por regularizar» 142: they do not fit on one line, and on a 360 phone less. The red line below already says it. Perfil keeps «Pago por regularizar», on its own line.
- **E-D02d** shows `clock` beside «Esperando nuevo comprobante», not two bars.
- None of these screens has a tablet board; the tablet uses the same texts.

**Release note.** A staff app still on 1.6.0 keeps sending the reason «Ya usó su congelamiento» to the client until it updates.
