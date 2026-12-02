# Follow-up — App redesign: the owner's decisions of 2026-12-01

Targets: Client phone `design/client/phone/` (94 boards: 93 redrawn, `C16h2` new), client tablet `design/client/tablet/` (13 boards: 11 redrawn, `16Ts` and `16Th2` new), staff phone `design/staff/phone/` (`E-A11`, `E-A11a`, `E-A11b`, `E-A11c`, `E-A13b`, `E-D25`, `E-I08`), staff tablet `design/staff/tablet/` (`E-D25T`) and the system boards `SYS-rediseno-3-estados` and `SYS-rediseno-4-reglas`.

Written on 2026-12-01. The owner closed the open decisions of the redesign («option 3»). The table with all ten is in `docs/design/redesign-coverage.md`, «Decisiones de la dueña (2026-12-01)». This follow-up brings every board in line with them.

## What changes

1. **«Tus invitadas» is drawn** (decision 2). Her own invited friends, by name and initial on a disc, with the invitation's status and the next step (or «No recibió la clase gratis.»): `C16s` (scrolled to the end, CP-D-29), `C16h2` (no paid plan, friends already invited, CP-D-30) and the tablet `16Ts` and `16Th2`. Rule 34 does not apply to her own invitees.
2. **Reservar in option 3's words everywhere** (decisions 3, 4 and 6): free places as «7 lugares», the solid label «1 lugar», the label «Llena»; a dot under each day she has a booking on (lun 30, mié 2). The class detail says «5 lugares» / «1 lugar» / «Llena», Reprogramar «trainer · N lugares». 03T's detail now says «1 lugar», like its list.
3. **Promotion without «Ver más»** (decision 5): `C02p` and the system boards.
4. **Mis reservas** (decision 6): the next booking says «Cancelas gratis hasta…» (the class hour less 2 h 30) outside the window; «Reservar otra clase» ends the list; the following bookings open their detail with an arrow; the places on the card are «1 lugar» or «Llena». On the tablet, Próximas and Historial sit side by side with no selector (`05T`, `05Tb`, `05Tc`, `07Te`); «Ver todo el historial» opens `07T`.
5. **Mi agenda unified** (decision 8): every trainer agenda board, `E-D25` and `E-D25T` included, carries `E-I01`'s card (next class on top, the week under it, «3 de 8», «Ver la lista»), without the pill or initials.
6. **Inicio on an Android tablet** gets «Tus próximas clases», as the reference 02T.

## Unchanged

Every other board. Decisions 7, 9 and 10 were already drawn. The ~45 «estados que parecen un error del código» are fixed when the redesign is coded, with no board change.
