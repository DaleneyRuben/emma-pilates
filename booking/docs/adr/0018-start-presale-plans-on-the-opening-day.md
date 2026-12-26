# Start a Plan sold before the opening on the Opening Date

Status: accepted (owner, 2026-12-23). It replaces the presale part of [ADR-0005](./0005-validity-in-days-with-a-chosen-start-date.md); the rest of ADR-0005 stands.

While the Opening Date is still ahead, a Plan sold starts on the Opening Date by default, and the Client or the desk may choose another day up to 14 days after it (the Studio Settings limit). «Hoy» and every other day before the opening are not offered.

ADR-0005 offered today through 14 days, with today chosen, plus the Opening Date. A Client who bought in the presale and left the day as it was would have spent her Plan while the studio was closed.

**The server holds the rule, for every app.** A sale that asks for a day before the Opening Date is stored with the Opening Date, and the answer carries that date. The apps before 1.7.0 always send today, so refusing it would stop them from selling at all. A day past the limit is still refused with `start_date_out_of_window`.

It holds for a sale whose Start Date is chosen, also one that replaces a Guest Pass or a Courtesy Access, which then ends the day before.

It does not change:

- a renewal of a Plan that still has classes, which follows that Plan's end ([ADR-0013](./0013-next-plan-chooses-its-start-within-four-weeks.md));
- a Guest Pass, and the Courtesy Access an Administrator gives, which is not a sale;
- a studio that has opened, the Opening Date itself included. One with no Opening Date yet sells no Plan ([ADR-0022](./0022-keep-the-schedule-closed-until-booking-opens.md)).

**Moving the Opening Date moves what was sold** (owner, 2026-12-23). When an Administrator sets a new Opening Date that is still ahead, every paid Plan that has not started, every transfer in review and every open purchase that would start before it starts that day instead, with all its days. A later start stays, and an earlier opening, or none, brings nobody back. A Plan already running and free access are not moved. On the day the studio was to open, a Plan that starts that day counts as not started. It happens in the transaction that saves the rules, so a second Administrator with the same form gets the version conflict and nothing moves twice. Each move is audited with the day before and after; nobody is notified.

A sale nobody confirmed cannot be edited, so its new day is read from the versions of the Studio Settings: it starts no earlier than an Opening Date set after it was sold. If her first Plan was moved onto that day, the sale follows it. Nothing else is stored.

Two Plans of one Client that would both start before the new day follow each other from it. The days a new Opening Date adds to a sale are the studio's delay, so they never count toward a founder's gap: they are read from the audit of the move.

## Consequences

- The Staff app before 1.7.0 says «ya está activo» after a presale sale, although the Plan starts later.
- Classes booked on a Plan before its new start are left as they are: the studio cancels those classes, which returns them.
- «Día de apertura» as a tile of its own is no longer used.
