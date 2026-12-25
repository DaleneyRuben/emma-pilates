# Count a Plan in the days the studio is open

Status: accepted (owner, 2026-12-23).

The studio closes some days: blockades, a holiday, repairs. Until now each class was cancelled by hand, each Client got a notice for each class, and nobody got the days back. «Cerrar días» does it in one step for a Branch, from today to thirty days ahead: it cancels the classes and the Evaluations, returns the Bookings, and sends one notice to each Client, one to each Trainer and one to each Nutritionist with Evaluations inside.

**Giving the days back is a choice made each time.** The web starts with it on, except for a holiday, or when another Branch stays open. When it is on, every Plan gains the closed days, whichever Branch the Client goes to: a Plan works in all of them. So do Guest Passes and Courtesy Access.

- A Plan the closure reaches gains all its days, also one that ends inside it.
- A Plan that starts inside it gains the days left from its start. So does one sold once the closure is announced. Courtesy Access given afterwards ends on the day the Administrator chose.
- The next Plan and a sale nobody confirmed follow the first Plan, as after a health pause.
- Two Plans that share days, such as a Guest Pass beside a paid Plan, each gain their own closed days and neither moves the other.
- A renewal that cuts short a Plan with no classes left keeps the day she chose, and gains the closed days when it is confirmed.
- **A Plan with no classes left delays nothing** (owner, 2026-12-23): the next one, paid already, keeps its day. So does a paid Plan behind a Guest Pass whose class is used. A class the closure itself gives back counts as left, and then the next Plan follows as above. So does a guest class still to come.
- A day two closures share counts once. So does one that a health pause or a Freeze covers.
- The closed days do not count in the days a founder has to renew and keep her discount.
- The expiry reminder is sent again for the new end date when the closure came after it, as with a health pause or a Freeze (2026-12-23).

Only the Administrator closes days, or sees what closing would do; the Coordinator still cancels one class at a time.

It is one transaction: all of it happens or none does. It cannot be undone.

## How it is held

**A closed day that was given back is not a day of any Plan.** Every length is counted in the other days: a Plan's own, those of a pause, those a sale cut from the Plan before it, and the founder's limit. `closed-days.ts` is the only place that counts them, and with no closure it gives the same dates as before. This is why the order does not matter: a pause over days already closed gives only the others, and when the studio closes over a pause already granted, those days stop being the pause's and become the closure's. Taking the pause off later leaves the closed days in the Plan.

The Plans are moved with the function health pauses and Freezes use (`movePlans`), not with a third one. `booking.studio_closures` keeps each closure, and `booking.studio_closure_moves` how far each Plan or sale moved. A sale cannot be edited, so its new start is read from there.

The transaction takes its turn with the sales (ADR-0117), so a Plan sold at that moment either is moved by the closure or counts it.

A next Plan or a sale moves by open days too, in both directions, so taking a pause off brings it back to the day it would have had. It never lands inside a Plan that still has classes. A new Opening Date (ADR-0018) moves each Plan with its open days.

The Plan with no classes left gains its days up to the eve of the next one. What does not fit is written as that next sale's own cut (`subscription.ended_early`), so voiding the sale gives those days back, and a class that returns to the old Plan passes to the next one ([ADR-0023](./0023-a-class-given-back-passes-to-the-renewal.md)).

The Plans, the notices and their pushes are written in a few statements, not one for each Client: a sale made meanwhile waits for the closure, and a sale gives up after ten seconds.

The hourly jobs, and a schedule that is resumed, publish no class on a day its Branch is closed, and the jobs no Evaluation slot.

Adding the days to each end once, and subtracting them wherever a pause overlapped, was the other option. Every later change to a pause would have needed to know which of its days had been given by whom.

## Consequences

- When the next Plan was bought to start some days after the first one ends, closing before or after a pause can change that start by the closed days between the two. No open day is lost.
- A founder place already lost does not come back with a closure.
- A class under way when the studio closes is let finish.
- A class booked with the next Plan, in another Branch or after the closure, stays booked when that Plan moves past it.
- A pause of the next Plan keeps its dates when the closure moves that Plan.
- A one-off class can still be created by hand on a closed day.
- The Nutritionist gets one notice with the count of the Evaluations cancelled (owner, 2026-12-23). Cancelling a single Evaluation from the studio still sends them none.
