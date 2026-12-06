# Drop the Weekly Cap, keep a recommendation, and let a late cancellation deduct the class

Status: accepted (2026-12-05)

Supersedes the Weekly Cap of [ADR-0006](./0006-weekly-cap-and-extra-classes.md); its extra classes stay.

The owner removes the Weekly Cap for every Client and every Plan, existing Subscriptions included, from the release that ships this decision (2026-12-05, PR 442). A client books as many classes a week as her allowance allows. Each Plan may instead carry **Recommended weekly classes**, a number the apps show as advice («Recomendado: 4 clases por semana») and that nothing enforces. The migration copies each Plan's cap into it, so the 60- and 90-day Plans keep recommending 3 or 4 and the 30-day Plans recommend nothing until an Administrator sets a number. The cap columns, including the Subscription and Payment snapshots, stay in the schema unread until a later release removes them.

Extra classes keep their Allowance Adjustments and their origins. With no cap to sit outside of, they are simply spent after the base allowance; nothing else about them changes. The Gift Class is still granted.

A client may now cancel inside the Cancellation Window. A late cancellation frees the spot, promotes the Waitlist, and does not return the class: the Booking is cancelled with its class deducted. Outside the window a cancellation still returns the class. The apps never call a cancellation «gratis»: they say the class returns to the plan up to 2 h 30 before, and is deducted after. Waitlist promotion therefore no longer stops at the window; it runs until the Session starts. Joining a Waitlist still closes when the window opens, and Reschedule stays the window's other option.

Considered: keeping promotion closed inside the window, as before. Rejected by the owner: a late cancellation would leave a spot nobody can take.
