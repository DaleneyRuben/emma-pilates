# Follow-up 362: the staff app as approved for 1.7.0

Targets: 57 boards in `design/staff/phone/` and `design/staff/tablet/` drawn again, and 91 new ones.

- **Inicio, administradora.** Drawn again: E-D01, E-D01a to E-D01g, E-D03, E-D01T, E-D01T2, E-D01fT, E-D01gT. New: E-D01h to E-D01n; on tablets E-D01TH, E-D01T3, and E-D01a, E-D01f, E-D01g, E-D01h, E-D01j and E-D01l in the sizes they lacked.
- **Titles on tablets.** E-K06T, E-K06aT, E-K06bT, E-M01p, E-M01q and E-M01r in their three sizes, E-I01T, E-N01T, E-N01aT, E-S01T, E-S01T2, E-S05T, E-S05kT, E-S05kTH, E-A12T. New: the lying iPad and the Android tablet of those that had only the upright iPad, and E-I01cT (long name, large text).
- **Registrar pago.** E-P02, E-P02b, E-P02c, E-P03, E-P03a, E-P03b, E-P04, E-P05, E-P05a to E-P05e, E-P09, E-P09a, E-P02T, E-P02aT, E-P09T, E-P09aT. New: E-P02d to E-P02g, E-P03c, E-P09c, and the lying iPad and the Android tablet of the four tablet boards.
- **Caja.** E-S07 and E-S07T. New: E-S07c to E-S07n, E-S05c to E-S05e, and on tablets E-S07, E-S07c, E-S07d, E-S07f, E-S07l and E-S05c in the sizes they lacked.
- **Inicio, coordinadora, on a phone.** E-K06 and E-K06b.

Every new tablet screen has three boards: iPad upright, iPad lying and Android tablet.

**The discrepancy.** On 2026-12-24 the owner approved these screens for 1.7.0 and asked for `design/` to follow them. The boards still showed the earlier screens. The approved drawings settle every measure; the boards carry them without the status bar, which the system draws.

- **The administradora's Inicio changed place as work came and went.** It has eight boxes that never move: Sueldos, Caja de hoy, Fallas, Pausas, Asistencia, Días libres, Clientas and Facturas, in two columns on a phone and four on a tablet. A box with nothing pending says «Al día». With no payments to confirm the card says «No hay pagos por confirmar». A till that does not match says how much, «Faltan Bs 20». A figure that did not load is a dash, never «Al día». An amount that does not fit loses its icon, never a digit. The coordinadora keeps her own Inicio.
- **On tablets the title started away from the column.** It starts where the column starts, and so does the back arrow: 560 on Mi agenda, Mis pagos and the coordinadora's Inicio, 640 on Hoy, 520 on Cerrar caja and Caja cerrada. The list columns keep their width.
- **Registrar pago opened with Efectivo marked.** The question is «Elige cómo paga», nothing is marked on opening, and the two options are 76 high. The button waits for an answer. An error sits just above the button. On tablets the coordinadora's screen also uses the 520 column.
- **A till that does not match closed without saying why.** It asks «¿Qué pasó?» with one-tap answers, different when money is missing and when there is money over; «Otra cosa» asks for a few words. Whoever answers later finds «Decir qué pasó», and an answer can be changed with «Corregir». The next day Cerrar caja reminds her of a difference nobody explained. A till that matches asks nothing.
- **E-K06, E-K06b and their tablet boards** drew a stray «6» over the page. It goes.
- **E-M01pT2, E-M01qT2, E-M01rT2 and E-S01T2** are Android boards that were drawn at the size of an iPad. They go to 800 × 1280.

## What stays untouched

Every other board of the staff app, the client app, the web and the design system. The coordinadora's Inicio keeps its content and its tiles. Every rule, price, message to a clienta and link stays as it is.
