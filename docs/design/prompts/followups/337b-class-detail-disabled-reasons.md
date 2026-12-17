# Follow-up 337b — Class detail: a refusal a retry cannot fix turns «Reservar» off

Targets:

- `design/client/phone/`: `C04k2`, `C04k3`, `C04k4`, `C04k4b`, `C04k6`, `C04k7`, `C04k8`, updated in place.
- `design/client/tablet/`: 7 new boards, with their `canvas.json` entries.

Written on 2026-12-17 as an addition to follow-up 337, on the same canvas. The owner asked for it on 2026-12-17 («Sí, agrégalo así»).

## What the owner decided

When booking a class is refused for a reason that trying again can never fix, the primary button turns off and its label gives the reason. This is how `C04d-detalle-sin-clases` already works (an off «Sin clases en tu plan» button with `aria-disabled`). The red notice above the button stays as it is today. A refusal that a retry can fix, such as a network error (`C04k`), keeps «Reservar esta clase» on.

| Board | Red notice (unchanged) | The off button's label |
|---|---|---|
| `C04k8` | «No te quedan clases en tu plan.» | «Sin clases en tu plan» |
| `C04k4` | «Tu plan está congelado hasta el jue 3 dic.» | «Tu plan está congelado» |
| `C04k4b` | «Tu plan está congelado en esa fecha.» | «Tu plan está congelado» |
| `C04k2` | «Podrás reservar a partir del lun 7 dic.» | «Tu plan empieza el lun 7 dic» |
| `C04k3` | «Tu plan todavía no empieza.» | «Tu plan aún no empieza» |
| `C04k7` | «Ya tienes una reserva en esta clase.» | «Ya reservaste esta clase» |
| `C04k6` | «Tu pase de invitada ya se usó.» | «Ya usaste tu pase de invitada» |

Draw the off button exactly as `C04d` draws it: the same colours, the same `aria-disabled="true"`, and the label in place of «Reservar esta clase». Everything else on these boards stays as it was, including the deadline row from follow-up 337.

## New boards

### `design/client/tablet/`

Each one is the tablet twin of its phone board, built on the `04T` layout with the same notice and the same off button:

- `04Tk2-detalle-plan-aun-no-empieza`
- `04Tk3-detalle-plan-aun-no-empieza-sin-fecha`
- `04Tk4-detalle-rechazo-plan-congelado`
- `04Tk4b-detalle-rechazo-plan-congelado-sin-fecha`
- `04Tk6-detalle-pase-de-invitada-usado`
- `04Tk7-detalle-ya-tienes-reserva-en-esta-clase`
- `04Tk8-detalle-ya-no-quedan-clases`

The client tablet set has no landscape or Android-tablet board of the class detail, so there are no further twins.

## Unchanged

`C04k` (a refusal that a retry can fix) keeps «Reservar esta clase» on.
