# Follow-up 337j: fixes from the independent audit of 337h and 337i

Written on 2026-12-17 for the same canvas. The audit report is in `337hi-audit.md` in the session scratchpad. Change only what each item names, and copy styles from the reference given.

1. **`E-P02a`, `E-P02aT`:** «La clienta tiene un pago en revisión.» still uses the red error notice (a «!» icon, a border, `role="alert"`). Replace it with the staff neutral notice exactly as `E-R05` draws it: ink colour, the info icon, and no `role="alert"`.
2. **All Option A notices on `C04*` / `04T*` (the 25 boards from 337h):** use the info «i» icon, path `M12 11v5.500M12 7.500v.3`, as `C12j`, `E-R05` and the RW boards do, not the «!» from the C04k error. The red retry line on `C04f3` keeps its «!».
3. **`C04h`:** the `datos` card ends with a divider and nothing after it. Remove that divider so the card closes the way `C04c` closes.
4. **`C04j`:** swap the old light class card at the top for the dark hero card (`tarjeta-principal`) that every other C04 board has, and copy it from `C04d`.
5. **`04Tk2`–`04Tk8`, `04Tk4b`, `04Tq` and the other blocked tablet boards:** wherever the selected class shows «1 lugar», set it to «5 lugares», in both the list row and «Lugares», as on the phone boards. The guest boards already show 5.
6. **`E-R05`, `E-R05T`:** the reason appears twice, once in the header chip «· 0 clases disponibles» and again in the line. Remove the «· 0 clases disponibles» part from the header chip and keep the line and «Registrar pago», which the owner approved.
7. **`RW-horario-reservar-confirmar` (+ `-cel`):** remove the clause «le quedan 0 de 24», which repeats the reason.
8. **`RW-horario-reservar-*` (all three, + `-cel`):** remove the second neutral notice «La reserva usa una clase de su plan y le llega el aviso como si reservara ella.» It describes a booking that can no longer happen. The dialog title stays.
9. **`RW-horario-reservar-rechazada` (+ `-cel`):** the line becomes «La clase se llenó mientras elegías.» Its old instruction pointed to the waiting list while the only button is «Elegir otra clase».

Not changed, waiting for the owner: the blocked screens that still show a form nobody can send. These are the «Motivo» field and the bookings note on `C12j*`/`12Tj*`, and the payment form on `E-P02a`/`E-P02aT`.
