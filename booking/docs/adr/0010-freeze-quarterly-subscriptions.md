# Let a client freeze a quarterly Subscription once

Status: accepted (2026-10-23), amended (2026-12-22): a next plan no longer limits it

A Subscription on a Plan of 90 days or more may be frozen once, for up to 15 days, never starting in the past, and only inside its current term. Once counts a requested or an approved Freeze. The owner decided (2026-10-29) that a refusal does not spend it: she can ask again with new dates. A next plan already bought does not limit it (owner, 2026-12-22; see below). The client asks from Mi plan with dates and a reason; an Administrator approves or refuses it, prompted by a push, and the client is told. An approval whose start is today or already a past Bolivia date is refused and changes nothing. Approving on the start day would keep that morning's class and still extend the plan. During the Freeze she cannot book, join a Waitlist, be promoted from one, or reschedule into it. Bookings and Waitlist entries already inside it are cancelled with their class returned, and the end date moves by exactly the frozen days. A Waitlist entry closed by a Freeze is stored as `session_cancelled`. That reason is untrue — the Session was not cancelled — and the deciding Administrator is not stored on the entry. Nothing reads the reason today. A later item may add a `frozen` reason. A founder keeps her membership through a Freeze.

Approval stays with the Administrator because a Freeze changes what the studio owes; letting clients freeze alone would make the rule a right to extend.

## What comes after the plan (2026-12-22, for 1.7.0)

Until then a queued renewal capped the window, so a Client who renewed early lost the Freeze she had paid for. Now nothing moves while the Freeze is only requested. An approval gives the frozen days to the plan, and every later paid plan and every sale still to confirm follows with the rule of the health pause ([ADR-0017](./0017-pause-a-plan-for-health.md)), keeping its own length. The plans are read again at the approval, so a renewal bought while the request waited moves too.

- A Booking already made in the next plan on a day that plan no longer covers is cancelled and its class returned. The review lists every Booking the approval cancels, on the frozen days or in the next plan, before anybody decides. The Client's notice adds how many, only when there is one; the lock screen keeps the first sentence.
- Voiding the sale of the frozen plan ends its Freeze yesterday, or takes it off when it had not started. The next plan and an unconfirmed sale come back, except for the days already frozen.
- When a later plan has a pause of its own, the approval is refused with `freeze_next_plan_paused`: moving that plan could leave its pause before its first day.
- `freeze_moves` holds how many days each plan or sale moved. The start written on a Payment or a Purchase Intent cannot be edited, so a sale's days are read on top of it. When a health pause removes or cuts short the Freeze, what came after comes back by those days at most, never before the day it was sold for. One sold while the health pause had the Freeze removed follows that pause both ways, because its start was given without those days. A Freeze approved before this change has no rows, so nothing it left in place moves.
- An approval is refused, like a request, while an Observation holds the plan ([ADR-0015](./0015-observe-a-confirmed-transfer-and-hold-its-subscription.md)).
- The expiry reminder is sent again when the approval came after it. The renewal bonus reads the new end date, and a founder's gap keeps its length.
- The Client app on 1.6.0 still works out the cap by itself from `queuedPlanStartsOn`, so she must update to choose more days. Its answer is right, only shorter.
