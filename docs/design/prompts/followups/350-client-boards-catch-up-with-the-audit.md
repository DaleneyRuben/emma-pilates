# Follow-up 350: client boards that had fallen behind, corrected after the 1.7.0 audit

Targets: 61 boards in `design/client/`: 59 corrected and two new (`C19l`, `19Tl`). Two boards are retired (`C12h2`, `C12j4`). No staff or web board changes.

Written 2026-12-24. The owner approved the texts and decisions marked «approved» on 2026-12-23 and 2026-12-24. The rest copy what the app already does or a newer approved board. `docs/design/redesign/kit/correcciones-clientas.cjs` draws them from the approved 1.7.0 boards; every line it does not name stays as it was.

## 1. Approved texts and decisions

- **Evaluation without times** (`C13n`, `C13n2`, `C13u`, `C13k4`): «No hay horarios por ahora.», and nothing about a limit per month. `C13u` and `C13k4` keep their file names and change their titles.
- **Cancelling an evaluation** (`C13x`): «Podrás reservar otra.».
- **Waitlist in El estudio** (`C28`, `C28b`, `28T`, `28Tb`): «Si hay lugar, te reservamos y te avisamos.».
- **«Marcar leídas» was refused** (new `C19l` and `19Tl`): «No pudimos marcarlas como leídas.» in the refusal strip, over the unchanged list.
- **A refusal over a button is red** (`C24e`, `C25e`, `C25g`, `C25h`): border, icon and words in Destructivo #A04640 on #FFFDFA. The same box in the four.
- **The pause has no deadline before the plan ends**: `C12h2` and `C12j4` are retired.
- **A button that is sending** shows the ring beside its words (`C04y` is the model). `C05c2` had no ring; its × is locked.

## 2. Boards behind the app or behind a newer board

- `C02b2`, `C02j`: without the line under the title of the plan card, «Mira los horarios» and «Agenda tu cita», like `C02b`.
- `C05`: «Cancela y vuelve a tu plan hasta lun 30 · 06:30», like `C05c`.
- `C05i`, `C05g2`: today's card offers «Reprogramar» and «Cancelar reserva», like `C05q`. `C05i` loses the notice that cancelling was no longer possible, and its row of today gets «Reprogramar». In both, and in `C05q`, «Cancelar reserva» opens the late cancellation of `C04z2`.
- `C05f`, `C05l`, `C05l2`, `C05o2`: «Salir de la lista de espera» starts at 58, under the row's texts.
- `C13k`: «Cuesta Bs 100.».
- `C16c`: a free code is not an error, so nothing is red. `C16l`: the loading card is #DABDB8, so its bars show.
- `C19b`, `C19h`, `19Tb`: «Abrir Ajustes» in Rosa profundo, like every link.
- `C19s`, `19Ts`: the short text without the days of the pause.
- `C22b2`, `C22b3`: without «Falta 1 dato para guardar»; that box appears from three wrong fields.
- `01Tm`: without «Ir atrás». `C06c`, `C06d`, `06Td`: «Daniela Ortiz · 50 min». `C05d6`, `C05d7`, `07T`: the line about missed classes at 14.
- `02Tp`, `02Tp2`: greeting of 34 and button label of 19, like `02T`. `02Tp2` also takes the iPad's margins of 32, «Reservar otra clase» and the next class card of `02T`, with its drawing and «Ver mi reserva».
- `03T`, `03Tr`: the list of 392 with the dividing line, like `04T`.
- `08Tm3`, `08Tm4` (six boards): the sheet is centred, 540 wide, with no handle, as [340a](./340a-centred-tablet-face-id-offer.md) says for every tablet sheet.
- `12Ti`, `12Ti2`: without «Puedes pausar hasta 15 días, una vez por plan.», like `C12i`.
- `18T`, `18Tu`, `18Tw`: the flag before the phone, like `C18`.
- `19Tp` (three boards): the heading and the 640 column of `19T`.

## Not changed

- `C14e1`, `C13v4` and `C13f3` draw states that today's server never sends. Nobody has decided to retire them.
- `C12i7` keeps «Falta 1 dato para guardar»: the pause form shows it from the first missing field.
