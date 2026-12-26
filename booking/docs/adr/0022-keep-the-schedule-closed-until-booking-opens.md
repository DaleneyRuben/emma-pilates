# Keep the schedule closed until booking opens

Status: accepted (owner, 2026-12-23); a studio with no Opening Date is closed too, and sells no Plan (owner, 2026-12-26).

While the Opening Date is still ahead, or the studio has none yet, the schedule belongs to the team only. A Client gets no classes from the API, neither listed nor opened by a link, and nobody books, joins a Waitlist or reschedules, the team included (`booking_not_open`). Staff go on seeing and editing the schedule.

The schedule is loaded a few days before the opening, so any day the apps promised for booking could be false.

**It opens by itself on the Opening Date**, at midnight in Bolivia, so a studio that never announces it does not stay closed. One that has passed changes nothing.

**An Administrator may open it earlier**, with «Avisar que ya pueden reservar» in Horario. It happens once, only while the Opening Date is ahead and the first week (that day and the six after it) has classes, and it opens the schedule and tells every Client with a confirmed Plan yet to start. A payment in review gets no notice, and nobody gets one when the schedule opens by itself. Who cannot book yet, because the first Plan that covers a class starts past the Booking Window, is told the day it becomes possible, the one Inicio shows, instead of «Ya puedes reservar tu primera clase» (owner, 2026-12-23). It opens Mi plan, by the notice's destination. The other Roles, the Coordinator included, neither read nor send it: the server refuses them and Horario tells them only that Clients cannot book yet.

The announcement is a column of the Studio Settings version (`booking_announced_at`). The versions are immutable, so announcing writes a new one, and every later version carries it forward. A new Opening Date after the announcement neither closes the schedule nor sends a second notice. The Booking Window still applies: a class further away than it cannot be booked yet.

**Once open it stays open.** A new Opening Date set after the studio opened does not hide the classes again: the studio cancels the classes of the closed days as always. An Opening Date brought forward to the same day opened it that day. One typed in the past by mistake opened nothing, so correcting it closes the schedule again.

**Without an Opening Date no Plan is sold either.** A Plan starts on the Opening Date at the earliest ([ADR-0018](./0018-start-presale-plans-on-the-opening-day.md)), so a purchase cannot be started or changed to another Plan, and Staff cannot sell one in cash, by QR or by transfer: the server answers `opening_date_not_set`. A purchase already open when the date is taken away is still finished: until its deadline it takes its receipt and is sent, because she may have paid (owner, 2026-12-26). It is reviewed as always, and its Plan starts on the day it was sold for, or the day it is confirmed when that one has passed. A payment already sent is still confirmed or rejected, and Courtesy Access and nutrition evaluations go on. The preventa notice waits for a visible Plan and an Opening Date. Setting a date starts the preventa; it does not open booking.

The Client app then says «Muy pronto» on Inicio, Planes and Mi plan, and Reservar shows the way to the first class. While she has an open purchase, Inicio leads with it and Planes opens its payment; once it ends or she closes it, «Muy pronto». The Staff app says «Podrás vender planes cuando haya fecha de apertura.» where a Plan would be sold.

**A studio that opened stays so without a date.** Taking the Opening Date away closes nothing once it arrived or an Administrator announced it.

**Apple's and Google's reviewers are not held back.** Their Branch is always open and sells its Plans ([ADR-0114](../../../docs/adr/0114-wall-off-the-store-review-branch-in-every-prisma-client.md)), so the public studio rules read the credential when one is sent.

A Client still opens a class she is booked in or waits for, and may cancel it, but not change it for another. A place that frees up promotes nobody from its Waitlist. Nutrition evaluations keep their own agenda.

The apps read `bookingOpen` in the studio rules; without it they take booking as open. The 1.6.0 app shows days without classes and, for a refused purchase, its general failure.
