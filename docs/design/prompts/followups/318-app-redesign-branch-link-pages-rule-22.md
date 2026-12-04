# Follow-up — App redesign: rule A on the client link pages, rule 22's wording, E-I05a's header

Targets: client phone `design/client/phone/` (`C21a`, `C21b`, `C21c`, `C21d`, `C21e`, `C26`, `C26b`, `C26c`, `C26d`, `C26e`); client tablet `design/client/tablet/` (`21Tb`, `26T`); staff phone `design/staff/phone/E-I05a`; the system board `SYS-rediseno-4-reglas`.

Written on 2026-12-04, after [317](./317-app-redesign-branch-retry-destructive.md), from the independent check of 317. It corrects three things 317 left out or worded too tightly; everything 317 says still holds.

## What changes

1. **Rule A reaches the client link pages.** 317 drew the branch on the access pages with no back control, but missed the client pages a link opens: they have no «‹», no field and no branch, while their staff twins (`E-A06a`, `E-A07`, `E-A08`, `E-A08a`, `E-A09`, `E-A10`, `E-A10b`–`E-A10d`) and `C01k*`, `C01v` draw it. From here on, read rule A as: an access page with no back control and no form draws the branch, whatever its title's length and whether it shows the logo.
   - Branch added (12 boards): phone `C21a`, `C21b`, `C21c`, `C21d`, `C21e`, `C26`, `C26b`, `C26c`, `C26d`, `C26e` (the 112 px tag `C01k3` draws); tablet `21Tb`, `26T` (the 145.6 px tag `01T Iniciar Sesión` draws). The tag goes first inside the screen, as on its siblings; a long title runs under the branch as it does on `C01k2` and `E-A08a`.
   - The forms keep no branch: `C21`, `C21f`, `C21g`, `C21h`, `C21r`, `21T`.
2. **Rule 22 says what the boards draw.** 317 made it read «su botón es de contorno con el rol Destructivo», stricter than the boards: on the phone «Cerrar sesión» is the Destructivo logout card, and row actions such as «Cancelar reserva» stay links. Rule 22 now reads: «Lo que termina algo (cancelar, cerrar sesión, rechazar) nunca es el botón sólido; usa el rol Destructivo (el botón de contorno, o el enlace de la fila o la tarjeta de cerrar sesión donde la pantalla los dibuja) y pide confirmación.»
3. **`E-I05a` keeps the header and the way back.** The roster's load failure was marked without a header, but the screen keeps «‹ Agenda» and its title over the error, as the code does. It draws the header its sibling `E-I05` draws, titled «Quién viene» (the count is unknown while the list failed to load), and loses `data-sin-encabezado`. Still no branch: it is a pushed screen.

## Unchanged

Every other board and everything else on these boards, including the other rules of `SYS-rediseno-4-reglas` and its preview height.
