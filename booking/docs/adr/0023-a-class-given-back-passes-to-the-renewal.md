# Pass a class given back during the review to the renewal

Status: accepted (owner, 2026-12-23). It completes the Early Renewal of [ADR-0005](./0005-validity-in-days-with-a-chosen-start-date.md) and the void of [ADR-0012](./0012-sales-controls-and-invoice-data.md).

A Client with no classes left renews by transfer for a day she chooses, and her current Plan is to end the day before. While the studio reviews the transfer, that Plan can get a class back: a gift, a campaign, an invitation, a class the studio returns. The Plan then counted as one with classes left, whose renewal starts after its end, so the day no longer matched and the studio could not confirm money already paid.

- **The renewal is confirmed for the day she bought it for**, and the old Plan ends the day before.
- **The class passes to the new Plan** as an extra one, on top of the classes she bought.
- **A class already booked** before the new start stays on the old Plan. One booked from the new start on passes to the new Plan with the class that pays for it, so none of the bought ones is spent.
- **Voiding the renewal** gives the old Plan its days back, the classes she did not use, and what she had booked with them before the sale was confirmed. A class she took stays used.

A sale in cash is confirmed on the spot, so nothing can come back in between. A class given back before it is there when she pays, and the renewal waits for the end of the current Plan as always.

## How it is held

No new table or column. A sale judged on or before the end of the current Plan was made with no classes left: that is how `decideRenewal` tells it apart. `move-returned-classes.ts` then changes the Plan of the extra classes and of the Bookings, in the transaction of the confirmation. An extra class keeps its row, and so its origin. A class of the old Plan's own allowance arrives as a returned one, because the allowance of a Plan never goes over what was sold. Part of a grant she had begun to use is a minus on one Plan and a plus on the other.

The audit record `subscription.classes_moved` names everything that changed, and it is what a void reads to undo it (`return-moved-classes.ts`).

Restoring the class on the old Plan and leaving it there was the other option. She would have had until the eve of the new Plan to use it.

## Consequences

- A Plan spends its own classes before the extra ones, so on a void the class given back counts as used only when all the bought ones were used too.
- If the old Plan's end has already passed when the renewal is voided, its classes go back to a Plan that is over.
- A pause granted during the review moves the renewal behind the old Plan ([ADR-0017](./0017-pause-a-plan-for-health.md)), so the class stays where it is and the old Plan runs to its end.
- With three Plans in a row, voiding the second and then the third leaves on the third a class that came from the first. Voiding them from the last to the first gives everything back.
