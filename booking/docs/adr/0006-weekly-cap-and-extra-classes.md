# Cap weekly Bookings on long Plans and keep extra classes apart

Status: accepted (2026-10-23); the Weekly Cap is superseded by [ADR-0016](./0016-no-weekly-cap-and-late-cancellation-deducts.md) (2026-12-05)

A class allowance used to be a single pool spendable at any pace. The owner caps the 60- and 90-day Plans so that a client spreads her classes over the Plan: 3 Bookings a week on the Plans of 8 classes a month (16 and 24 classes), 4 on those of 12 a month (24 and 36 classes); 30-day Plans have no cap. The week is Monday to Sunday in Bolivia time.

Extra classes are recorded as **Allowance Adjustments** (`gift_new_client`, `invite_converted`, `campaign`, `courtesy`, `class_return`) with their author, never by editing the Plan's allowance or the Payment, so the origin of every class stays visible and reports can tell bought classes from given ones. They are spent after the base allowance, and they do not count toward the cap: past it, a Booking uses an extra class if one is left.

The cap applies to every way a Booking is made. On the Waitlist the owner chose (2026-10-23) that a client at her cap cannot join that week's Waitlist unless she has an extra class left, and promotion skips — but keeps queued — a client who reached her cap after joining.

Only an Administrator makes courtesy, class-return, and Campaign adjustments. The Gift Class (+1 on the first Plan a Client buys in her life, not for founders) and the invitation reward are applied by the system.

**A single class is not her first Plan (owner, 2026-12-24, for 1.7.0).** It neither brings the Gift Class nor uses it up: who buys a single class and then her first Plan gets the gift on that Plan. What is a single class is what the founder's 15 % leaves out ([ADR-0008](./0008-founder-membership.md)). A paid Evaluation is no Plan either. When the Plan that held an unused gift is voided, the gift passes to another active Plan of hers, never to a single class; if she has bought no other, her next Plan brings it. A gift that only held a class still ahead is unused, because the void cancels that class. One already used stays used, and no other comes. The reward of who invited follows the same rule: she wins her class with her friend's first Plan, and a single class does not count ([ADR-0021](./0021-an-invitation-waits-for-the-hosts-plan.md)).
