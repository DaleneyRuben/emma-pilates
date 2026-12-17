# Follow-up 337d: secondary actions use the outlined button, not an underlined link

Written 2026-12-17 on the same canvas as 337, 337b and 337c.

## Why

The owner looked at `C04q-detalle-otra-reserva-a-esa-hora` (the disabled «Otra reserva a las 11:00» button with the underlined link «Ver esa reserva» under it) and said she doesn't like the link at all. She asked for this to follow the same patterns as the other designs.

## The rule (taken from the approved boards)

A secondary action under or beside the main button is drawn as a full-width outlined button: **«boton» with background #FFFBFB, text #93615D, a 1.5px #93615D border, min-height 52px, radius 18px.** That is how `C04g` draws «Salir de la lista de espera», and 38 client phone boards use it. A destructive secondary action (`C04p` «Cancelar reserva») uses the same shape in #A04640. The underlined text link («enlace») belongs only to the sign-in and email screens (`C01*`). It is not used for an action under a booking button.

## Changes

Replace the «enlace» under the main button with the outlined button. Keep the label and the `href` it already had, and keep everything else on the board. Leave 6px between the two buttons, as the action footer already does.

Client phone:

| Board | Main button | Secondary action, now an outlined button |
|---|---|---|
| `C04q-detalle-otra-reserva-a-esa-hora` | «Otra reserva a las 11:00» (off) | «Ver esa reserva» |
| `C04d-detalle-sin-clases` | «Sin clases en tu plan» (off) | «Comprar un plan» |
| `C04e-detalle-pago-en-revision` | «Pago en revisión» (off) | «Ver estado del pago» |
| `C04f`, `C04f2`, `C04f3` (pago rechazado) | as today | «Subir otro comprobante» |

Staff: on `E-S05k`, `E-S05kA` (phone) and `E-S05kT-cerrar-caja-teclado` (tablet), «No hay efectivo» becomes the outlined button the staff boards already use for a secondary action. Copy it from a staff board.

Tablet client: change any `04T*` twin of the boards above in the same way, if one exists.

## One pair for «another booking at that time»

`C04q` (phone) shows the state the app already knows before you tap: you have another booking at that time. `C04k9` and `04Tk9` (from 337c) showed the same state as a refusal after the tap. Keep one consistent pair:

- **Keep `C04q`** as the phone board, with the off «Otra reserva a las 11:00» and the outlined «Ver esa reserva».
- **Rework `04Tk9-detalle-otra-reserva-a-esa-hora` into the tablet twin of `C04q`:** the same off button and outlined «Ver esa reserva», built on the `04Tk7` layout, with no red notice. Rename it `04Tq-detalle-otra-reserva-a-esa-hora`.
- **Remove `C04k9`** from the canvas and from `canvas.json`. A booking the server refuses as «a esa hora» reloads the class and lands on the `C04q` state, so it needs no board of its own.

Update `canvas.json` (phone and tablet) and the counts in `design/README.md`.
