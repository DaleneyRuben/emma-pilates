# Start a Plan sold before the opening on the Opening Date

Status: accepted (owner, 2026-12-23). It replaces the presale part of [ADR-0005](./0005-validity-in-days-with-a-chosen-start-date.md); the rest of ADR-0005 stands.

While the Opening Date is still ahead, a Plan sold starts on the Opening Date by default, and the Client or the desk may choose another day up to 14 days after it (the Studio Settings limit). «Hoy» and every other day before the opening are not offered.

ADR-0005 offered today through 14 days, with today chosen, plus the Opening Date. A Client who bought in the presale and left the day as it was would have spent her Plan while the studio was closed.

**The server holds the rule, for every app.** A sale that asks for a day before the Opening Date is stored with the Opening Date, and the answer carries that date. The apps before 1.7.0 always send today, so refusing it would stop them from selling at all. A day past the limit is still refused with `start_date_out_of_window`.

It holds for a sale whose Start Date is chosen, also one that replaces a Guest Pass or a Courtesy Access, which then ends the day before.

It does not change:

- a renewal of a Plan that still has classes, which follows that Plan's end ([ADR-0013](./0013-next-plan-chooses-its-start-within-four-weeks.md));
- a Guest Pass, and the Courtesy Access an Administrator gives, which is not a sale;
- a studio with no Opening Date, or one that has opened, the Opening Date itself included;
- a sale already made. Moving the Opening Date later does not move it.

## Consequences

- The Staff app before 1.7.0 says «ya está activo» after a presale sale, although the Plan starts later.
- «Día de apertura» as a tile of its own is no longer used.
