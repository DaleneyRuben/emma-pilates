# Keep the schedule closed until booking opens

Status: accepted (owner, 2026-12-23).

While the Opening Date is still ahead, the schedule belongs to the team only. A Client gets no classes from the API, neither listed nor opened by a link, and nobody books, joins a Waitlist or reschedules, the team included (`booking_not_open`). Staff go on seeing and editing the schedule.

The schedule is loaded a few days before the opening, so any day the apps promised for booking could be false.

**It opens by itself on the Opening Date**, at midnight in Bolivia, so a studio that never announces it does not stay closed. No Opening Date, or one that has passed, changes nothing.

**Once open it stays open.** A new Opening Date set after the studio opened does not hide the classes again: the studio cancels the classes of the closed days as always. An Opening Date typed in the past by mistake opened nothing, so correcting it closes the schedule again.

A Client still opens a class she is already in. Nutrition evaluations keep their own agenda.

The apps read `bookingOpen` in the studio rules; without it they take booking as open. The 1.6.0 app shows days without classes.
