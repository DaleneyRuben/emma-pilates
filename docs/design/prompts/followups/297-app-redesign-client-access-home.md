# Follow-up — App redesign, batch 2: client access, Inicio and notifications on a phone

Targets: Client phone `design/client/phone/`: every board whose name starts with `C01`, `C02`, `C19`, `C20`, `C21`, `C26`, `CW` or `CP` (55 existing boards redrawn, 50 new ones added). The exact list with titles is in `docs/design/redesign-coverage/client-phone.md`, batch 2.

Written on 2026-11-29. Second batch of the redesign the owner approved as «option 3». It applies the system of follow-up [296](./296-app-redesign-system-and-reference-boards.md) (`design/system/SYS-rediseno-1` to `4`, the 36 rules) to the client app's access flow, its Inicio and its notifications, and draws the 48 states of `docs/design/missing-boards-2026-11.md`, section «Acceso, Inicio, notificaciones y página de invitación», that had no board.

## What changes

1. **Access.** Iniciar sesión in every state, Crea tu cuenta, Revisa tu correo, Cambiar correo, the email link outcomes, Recuperar contraseña, Crea tu contraseña and the invitation web pages. The older `C01` boards drew a sign-in layout the app replaced in follow-up 288; they are redrawn in the layout the app uses: the logo on the ground and the form in a white sheet anchored to the bottom.
2. **Inicio.** Every state: without a plan, payment in review or rejected, plan about to expire, guest class, frozen plan, the phone sheet, the biometric offer, loading, error and offline. The plan keeps the ring that says its total.
3. **Notificaciones.** List, empty, loading, error, swipe to delete, undo and the permission notice.
4. **Copy.** The words are those of the code on main. Where an existing board was stale the code wins: the notification titles and messages, «Vuelves el lunes 30.» on the frozen plan, the open row «Mira los horarios» without a plan.

## Decisions taken while drawing

Listed for the owner in `docs/design/redesign-coverage.md`: the white buttons the code puts inside a card become the screen's solid button under the main card; a payment or freeze notice is the main card and the next class becomes a white row; «Te invitó Lucía» carries a gift icon instead of the friend's initials; the long sign-up form is drawn at the top and at the end of its scroll; loading draws the shape of the screen instead of the breathing logo; the country flag is the emoji the code shows.

## Unchanged

The reference boards of 296 (`C01h`, `C01w`, `C01w2`, `C02`, `C02p`) except the Perfil phone line, which gains the flag the code shows; every board of the other batches; the system.
