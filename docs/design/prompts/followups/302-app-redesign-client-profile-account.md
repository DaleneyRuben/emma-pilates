# Follow-up — App redesign, batch 5b: Perfil and the account screens on the client phone

Targets: Client phone `design/client/phone/`: every board whose name starts with `C18` (except `C18-perfil`, redrawn in follow-up [296](./296-app-redesign-system-and-reference-boards.md)), `C22`, `C23`, `C24` or `C25` (16 existing boards redrawn, 37 new ones added). The exact list with titles is in `docs/design/redesign-coverage/client-phone.md`, batch 5.

Written on 2026-11-29. Second half of batch 5 of the redesign the owner approved as «option 3». It draws the states of `docs/design/missing-boards-2026-11.md`, section «Evaluaciones, Invita a una amiga, Perfil y cuenta», rows 36–68.

The first canvas («Rediseño opción 3 · sistema y pantallas de referencia») reached the 512 files one canvas can hold, so these boards and the next batches are exported from a second canvas, «Rediseño opción 3 · lotes 5 en adelante».

## What changes

1. **Perfil.** The composition of `C18-perfil`: title, identity block, «Editar», the plan card with its ring, grouped menus, «Cerrar sesión» and the footer. Plan about to end, ended, and no plan; Face ID and fingerprint rows on and off with the system alerts; the logout sheet; the password-updated toast; loading and error.
2. **Editar perfil.** Photo with «Cambiar foto» and «Quitar foto», the upload ring, the photo failure; the three fields with the phone field of the access screens; the form summary «Falta 1 dato para guardar» and each field error under its field; the pending email change card with «Reenviar correo» and «Cancelar cambio»; the country sheet; ONE solid button «Guardar cambios» at the end.
3. **Cambiar contraseña.** Three password fields and «Guardar contraseña»; each error under its field.
4. **Cerrar mi cuenta.** What closing the account does, as a list with icons; the promotions checkbox; the password; «Cerrar mi cuenta» in Destructivo outline in the fixed footer panel of the code, disabled until the password is written; the pending-payment block; loading and error.
5. **Envíanos tu opinión.** The type choice, the comment with its counter, «Enviar comentario», each refusal, and the thank-you page.

Boards drawn scrolled keep the header (and the back control) fixed at the top, as the code does.

## Decisions taken while drawing

Listed in `docs/design/redesign-coverage.md` under «Decisiones del lote 5».

## Unchanged

Every other board; the system.
