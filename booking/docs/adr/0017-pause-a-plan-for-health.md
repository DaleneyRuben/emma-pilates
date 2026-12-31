# Let the studio pause a plan for health, apart from the Freeze

Status: accepted (2026-12-22). The owner confirmed eleven rules and approved the recommended answers to 28 cases; the rest is marked in follow-up 347. She approved the five new tables the same day.

An Administrator or the Coordinator pauses a Client's plan from her file when her health keeps her away. The Client does not ask in the app. Any paid plan can have one, a single class included; a Guest Pass and a Courtesy Access cannot. There is no maximum length and no limit to how many, but two never cross. It does not spend the Freeze ([ADR-0010](./0010-freeze-quarterly-subscriptions.md)).

**Dates.** The last paused day is chosen, and she can book from the next one. The first day may be in the past if she attended no class on it or after it (only «Asistió» counts), even in a plan that has since ended, which comes back with the days it had left. The Coordinator goes back at most 60 days; further back only the Administrator does, and the Coordinator then changes its last day or ends it, not its first. It may be in the future, up to the plan's last day. The last day is yesterday or later. The plan gets as many days as were paused.

**What moves with it.** Bookings inside it are cancelled and returned. A no-show, an unmarked class and a late cancellation since the first day are returned too, without changing attendance or the Trainer's pay. The next plan moves by the days the current one really gets longer, also while its Payment is in review, and never before its original date. A Freeze in review is withdrawn; an approved one that crosses is removed and its right given back, or, once running, ends the day before. What that Freeze had moved after its plan comes back with it.

**Changing it.** Either role changes or ends a pause the other granted. Changing recalculates everything from the original facts, so doing it twice gives the same result. Ending makes yesterday the last day; before the first day has passed it is removed and all goes back, except the cancelled classes. A pause already over is not changed. When a removal gives back an approved Freeze, she reads its dates: «Vuelve tu pausa del 25 al 29 sep.» (owner, 2026-12-24).

**It cannot be granted** with a Payment under observation ([ADR-0015](./0015-observe-a-confirmed-transfer-and-hold-its-subscription.md)), or when no class would be left after the returns.

**Who knows.** The reason is health data. The Client reads «Tu plan está en pausa hasta el …» and never why. The Assistant sees the dates only, the Trainer nothing. The note is read only through the health pause's own endpoints: it is in no notice, audit record, report or export, except the copy of her own data she asks for ([runbook](../../../docs/runbooks/personal-data-requests.md)), and closing the account erases it. The Administrator can erase it before that, also once the pause ended or was removed (owner, 2026-12-24): the text goes from every half of a pause a renewal split, and the rows and their dates stay. Taking a pause off before its first day erases its note in the same act (owner, 2026-12-24); ending one that has started does not.

## Why its own tables

A column on `freezes` would have carried the note and the reason through every query that already reads a Freeze, and `freezes` allows one row per plan. Five tables of their own add to the database without touching what exists, so the code in production keeps working with the migration applied:

| Table | Holds |
|---|---|
| `health_pauses` | the dates, the note, the version and who granted it; an exclusion constraint forbids two that cross |
| `health_pause_changes` | each grant, change, end and removal, with the dates before and after |
| `health_pause_returned_classes` | each class it returned, once |
| `health_pause_freeze_effects` | what it did to a Freeze and how that Freeze was |
| `health_pause_sale_moves` | the days it moves a sale nobody confirmed yet, whose own start date cannot be edited |

## Consequences

- The apps on 1.6.0 receive it as an approved `freeze`, with no reason. They already block those days and show the date.
- `freeze` holds one pause and she can have more, in the current plan or the next one. The other paused days still ahead go in `otherPauses`, with their dates and nothing else, so with a plan in force or to come the app from 1.7.0 locks the same days the server refuses. They may come before the one in `freeze`, or be there without it, so the app reads each field on its own. The apps on 1.6.0 do not read it: they show those days free and say why when the booking is refused.
- Paused days do not count for «Para contactar» or the first 90 days, and the lifecycle messages wait as long.
- The expiry reminder is sent again for the new end date.
- A Founder Membership lost to a gap that the pause closes comes back, also when she bought again meanwhile: that purchase stays as it was paid, and the founder price is hers from the next one.
- A founder keeps her place and her price when the studio's pauses make the gap pass the limit and she had bought the next plan inside it (owner, 2026-12-22: «sí, que conserve su lugar de fundadora»). It happens when she buys for the last day allowed, 28 days after a plan that an approved Freeze had lengthened, and a health pause then removes that Freeze: the plan ends earlier, and the next one never starts before the day it was sold for. Confirming a sale already judges its gap, so a founder still active with a paid next plan had bought inside the limit; the nightly check then leaves her place alone when a health pause was granted, changed or ended after that. It does not when a paid sale of hers was voided since, or when she had lost the place by then and a pause gave it back. Buying late still loses it. A sale still in review needs no exception: it stays within 28 days of the plan's end.
- A renewal bought with no classes left that begins before the pause ends takes the pause with it ([ADR-0005](./0005-validity-in-days-with-a-chosen-start-date.md)).
- A pause a renewal split is one pause to the studio and to her: ending it ends both halves, and the preview shows both plans (owner, 2026-12-24). The reads say which rows are one pause in `wholePause`, from the audit record that the split wrote (`subscription.pause_carried`, `splitFrom`), never from the dates. A pause that began with its first half is ended, not removed, also on the day its second half begins.
- Voiding the renewal that split a pause puts it back on the first plan with its whole dates, so nobody changed it: «La dio» still names who gave it, and «La cambió» appears only for a change of its days or its note. The same when a sale takes a pause whole to another plan. Both stay in `health_pause_changes`; the read leaves them out by the instant of the sale or of its void (`kept-days.ts`, decided 2026-12-24).
- A plan that grows may reach another pause further ahead. It takes that pause and its days, and a sale still to confirm starts after them.
- Voiding the plan's sale ends its pauses, and the plans and sales after it come back as with any pause that ends.
- A change that would leave another pause of hers outside its plan is refused: the other one is changed or removed first. So is voiding a sale that would do it.
- An approved Freeze moves the next plan and the unconfirmed sales with this same rule ([ADR-0010](./0010-freeze-quarterly-subscriptions.md)).
- The renewal bonus reads the new end date. A month already paid does not change.
