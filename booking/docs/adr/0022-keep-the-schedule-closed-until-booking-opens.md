# Keep the schedule closed until booking opens

Status: accepted (owner, 2026-12-23).

While the Opening Date is still ahead, the schedule belongs to the team only. A Client gets no classes from the API, neither listed nor opened by a link, and nobody books, joins a Waitlist or reschedules, the team included (`booking_not_open`). Staff go on seeing and editing the schedule.

The schedule is loaded a few days before the opening, so any day the apps promised for booking could be false.

**It opens by itself on the Opening Date**, at midnight in Bolivia, so a studio that never announces it does not stay closed. No Opening Date, or one that has passed, changes nothing.

**An Administrator may open it earlier**, with «Avisar que ya pueden reservar» in Horario. It happens once, only while the Opening Date is ahead and the first week (that day and the six after it) has classes, and it opens the schedule and tells every Client with a confirmed Plan yet to start. A payment in review gets no notice, and nobody gets one when the schedule opens by itself. Who cannot book yet, because the first Plan that covers a class starts past the Booking Window, is told the day it becomes possible, the one Inicio shows, instead of «Ya puedes reservar tu primera clase» (owner, 2026-12-23). It opens Mi plan, by the notice's destination. The other Roles, the Coordinator included, neither read nor send it: the server refuses them and Horario tells them only that Clients cannot book yet.

The announcement is a column of the Studio Settings version (`booking_announced_at`). The versions are immutable, so announcing writes a new one, and every later version carries it forward. A new Opening Date after the announcement neither closes the schedule nor sends a second notice. The Booking Window still applies: a class further away than it cannot be booked yet.

**Once open it stays open.** A new Opening Date set after the studio opened does not hide the classes again: the studio cancels the classes of the closed days as always. An Opening Date brought forward to the same day opened it that day. One typed in the past by mistake opened nothing, so correcting it closes the schedule again.

A Client still opens a class she is booked in or waits for, and may cancel it, but not change it for another. A place that frees up promotes nobody from its Waitlist. Nutrition evaluations keep their own agenda.

The apps read `bookingOpen` in the studio rules; without it they take booking as open. The 1.6.0 app shows days without classes.
