# Follow-up 337h: blocked class detail states follow Option A, without the cancel row

Written 2026-12-17 for the same canvas as 337–337g.

The owner picked **Option A** from 337g («Opción A (Recomendado)»). She also asked to hide the cancel-deadline row on every blocked state («Ocultarla»).

## The pattern for every blocked state

- **Reason:** one neutral line with the reason, written as a sentence, with the date when there is one. Use the ink notice from `C04p-detalle-plan-en-pausa`, with the info icon as on `C04e-opcion-a`.
- **Next step:** at most one, shown as the outlined button from `C04g`, under the line.
- **No off button.** The disabled «…» button is gone.
- **Red only for errors that a retry fixes:** the network error on `C04k` and `04Tk`, and the line on `C04f3` that says «No pudimos iniciar un nuevo pago. Inténtalo de nuevo.». Both stay exactly as they are.
- **No cancel row:** remove the «Cancela y vuelve a tu plan hasta» or «Puedes cancelar hasta» row from the `datos` card. The rows above it stay. Close the card the way `C04c` closes it.

## Boards

| Board (and tablet twin) | Line | Outlined button |
|---|---|---|
| `C04d-detalle-sin-clases` | «No te quedan clases en tu plan.» | «Comprar un plan» |
| `C04e-detalle-pago-en-revision` | «Tu pago está en revisión. Podrás reservar cuando lo confirmemos.» | «Ver mi pago» |
| `C04f-detalle-pago-rechazado` | «No pudimos confirmar tu pago.» | «Subir otro comprobante» |
| `C04f2-detalle-pago-rechazado-preparando` | «No pudimos confirmar tu pago.» | «Subir otro comprobante» with the spinner, as today |
| `C04f3-detalle-pago-rechazado-error` | «No pudimos confirmar tu pago.» | «Subir otro comprobante», then today's red line |
| `C04h-detalle-lista-cerrada` | «La lista de espera ya está cerrada.» | none |
| `C04j-detalle-dia-congelado` | «Tu plan está congelado hasta el jue 3 dic.» | «Elegir otro día» |
| `C04k2` / `04Tk2` | «Podrás reservar a partir del lun 7 dic.» | none |
| `C04k3` / `04Tk3` | «Tu plan todavía no empieza.» | none |
| `C04k4` / `04Tk4` | «Tu plan está congelado hasta el jue 3 dic.» | «Elegir otro día» |
| `C04k4b` / `04Tk4b` | «Tu plan está congelado en esa fecha.» | «Elegir otro día» |
| `C04k5` / `04Tk5` | «Un pase de invitada no puede tomar el último lugar.» | «Elegir otra clase» (`href="C03-reservar.dc.html"`) |
| `C04k6` / `04Tk6` | «Ya usaste tu pase de invitada.» | «Comprar un plan» |
| `C04k7` / `04Tk7` | «Ya tienes una reserva en esta clase.» | «Ver mi reserva» |
| `C04k8` / `04Tk8` | «No te quedan clases en tu plan.» | «Comprar un plan» |
| `C04q` / `04Tq` | «Ya tienes otra reserva a las 11:00.» | «Ver esa reserva» |

Notes:

- **Same on tablet:** any `04T*` twin of the boards above gets the same change. If one is missing, draw it only when its phone board is a `C04k*` or `C04q`.
- **`C04k5` and `04Tk5`:** the caption «Es tu clase gratis de invitada» described the booking button. With no booking button it has nothing to describe, so remove it.
- **`C04i-detalle-comprobando-pago` is not changed.** It is a loading state that shows the off «Reservar esta clase» while the payment is checked. It is not a blocked reason.
- Buttons keep the `href` they already have. A new button links to `C03-reservar.dc.html` for «Elegir otra clase» and `C05-mis-reservas.dc.html` for «Ver mi reserva».

## Clean-up

- Remove the six 337g comparison boards from the canvas, from `client/phone/canvas.json`, and from `design/client/phone/`. That means the three `C04e`, `C04f3` and `C04k2` boards named `…-opcion-a-…` and the three named `…-opcion-b-…`.
- Do not delete the canvas itself.
- Update the counts in `design/README.md`.
