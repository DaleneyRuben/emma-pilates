# Booking & Membership

Class scheduling, subscriptions, and nutritionist evaluations for clients, trainers, and assistants at a Pilates studio, across one or more branches. Covers the client mobile app and the staff mobile app (shared by Trainers, Assistants, the Coordinator, Administrators, and the Nutritionist, routed by Role).

## Language

**Plan**:
A catalog definition of a purchasable offering — e.g. «8 clases» — with its price, a validity in days (30, 60, or 90), a fixed class allowance, optional Recommended weekly classes and an optional badge such as «Ideal para empezar» ([ADR-0005](./docs/adr/0005-validity-in-days-with-a-chosen-start-date.md), [ADR-0016](./docs/adr/0016-no-weekly-cap-and-late-cancellation-deducts.md)). Every Plan grants a fixed number of classes; there is no unlimited Plan. The price is the same whichever Class Type the classes are spent on. A Plan is non-transferable and non-refundable. A hidden Plan never appears in the Client or Assistant catalog; only an Administrator grants one, and only a hidden Plan may cost Bs 0 (Courtesy Access). Not something a client holds directly.
_Avoid_: Membership, package (when referring to the catalog entry), monthly plan

**Subscription**:
A client's access to a Plan over a fixed date range — from its Start Date to its end date, the Start Date plus the Plan's validity in days minus one — with a status (active/expired), a remaining class allowance carried over from the Plan, and any extra classes from Allowance Adjustments. A client can book only a Session on or after the Start Date and inside the date range, only once the Payment is confirmed, and only while allowance remains — each Booking consumes one unit, base allowance first. A Subscription is active while it is inside its date range and either has allowance left or still has booked Sessions ahead of it; it expires when the date range ends, or when allowance is at zero and no booked Session remains — classes still unspent at the end date are lost. Cancelling one of those last Bookings returns its unit to the same Subscription, so a returned class is never stranded. A Freeze moves the end date. A client may hold one future Subscription bought through Early Renewal. The client is sent a renewal reminder 3 days before the end date.
_Avoid_: Membership

**Start Date**:
The first day of a Subscription, chosen by the client (or the Assistant) at purchase: today by default, at most 14 days later (Studio Settings). Before the studio's Opening Date (presale), the Opening Date by default, at most 14 days after it ([ADR-0018](./docs/adr/0018-start-presale-plans-on-the-opening-day.md)).
_Avoid_: Activation date, purchase date

**Early Renewal**:
Buying the next Plan while the current Subscription is still effective. If the current Subscription still has classes (base or extra), the new one starts on a chosen day from the day after the current one ends through 28 days after that end, the day after by default ([ADR-0013](./docs/adr/0013-next-plan-chooses-its-start-within-four-weeks.md)). If it has none left, the new one starts on the Start Date the client chooses and the current one ends the day before; a class given back while that sale is in review passes to the new one ([ADR-0023](./docs/adr/0023-a-class-given-back-passes-to-the-renewal.md)). Only one future Subscription may exist.
_Avoid_: Auto-renewal, extension

**Recommended weekly classes**:
How many classes a week a Plan suggests a client take to see results, shown in the apps as advice and never enforced. It replaced the Weekly Cap on 2026-12-05: a client books as many classes a week as her allowance allows ([ADR-0016](./docs/adr/0016-no-weekly-cap-and-late-cancellation-deducts.md)).
_Avoid_: Weekly Cap, limit, quota

**Allowance Adjustment**:
A change of a Subscription's allowance by a number of extra classes, with a reason and its author, that never touches a Payment: Gift Class, an invitation converted (Guest Pass), a Campaign, a courtesy, or a class returned. Courtesies, class returns, and Campaigns are made only by an Administrator; Gift Classes and invitation rewards are automatic. Clients see each extra class with its origin.
_Avoid_: Bonus, credit, free class (without its reason)

**Gift Class**:
One extra class added automatically to the first Plan a Client buys in her life when its Payment is confirmed. A single class neither brings it nor uses it up, as it stays out of the founder's 15 %. Founders do not get it, and Courtesy Access or a Guest Pass is never a first Plan.
_Avoid_: Free trial, welcome credit

**Campaign**:
Extra classes an Administrator grants in bulk at given times of year (start of year, holidays) to every active Client, founders included, recorded as Allowance Adjustments. A Client without a current Subscription is owed them, and her next Subscription collects them. Never a price discount ([ADR-0014](./docs/adr/0014-a-campaign-reaches-every-active-client.md)).
_Avoid_: Promotion (a Promotion is carousel content), sale

**Founder Membership**:
A discount of 15 % on every Plan except the single class, from the founder's first Plan, held by one of the first 40 distinct Clients whose first real Payment is confirmed. The place is decided under lock when the sale is priced, while places remain, and becomes final at confirmation. It belongs to the person, not the Plan, and is lost automatically and for good when more than 7 days pass between one Subscription's real end and the next one's Start Date (gap = next start − (end + 1); a Freeze is not a gap). A next Plan sold before the previous one's real end, starting inside the Early Renewal window, is never a gap ([ADR-0013](./docs/adr/0013-next-plan-chooses-its-start-within-four-weeks.md)). Nor is one that only the studio's pauses widened after she bought the next Plan inside the limit ([ADR-0017](./docs/adr/0017-pause-a-plan-for-health.md)). The check reads every non-voided Subscription, except a single class bought before she became a founder, and also runs when the sale is confirmed. Not combined with a Gift Class; it does take part in Guest Passes and Campaigns. Voiding the granting sale frees the place ([ADR-0008](./docs/adr/0008-founder-membership.md)).
_Avoid_: VIP, loyalty discount

**Freeze**:
A pause of a Subscription on a Plan of 90 days or more: once per Subscription, counting a requested or an approved Freeze and not a refused one, up to 15 days, never starting in the past, and inside the current term. A next plan does not limit it. The client asks with dates and a reason; an Administrator or the Coordinator approves or refuses it. While its Plan's Payment has a live Observation it cannot be approved, only refused. Approval after the start has passed is refused and changes nothing; on the start day it is allowed, and keeps a class whose Session already started. During it the client cannot book, join a Waitlist, be promoted from one, or reschedule into it, and Bookings and Waitlist entries inside it are cancelled with their class returned the same way a cancellation returns it; the end date moves by exactly the frozen days, and the later plans and unconfirmed sales follow, only once it is approved ([ADR-0010](./docs/adr/0010-freeze-quarterly-subscriptions.md)). People read «Pausa» for it on every screen and notice (owner, 2026-12-22); the code, the API and the database keep `freeze`.
_Avoid_: «Congelamiento» on a screen; Pause, hold, suspension (in the domain)

**Health Pause**:
A pause of a Client's paid Subscription that an Administrator or the Coordinator grants when her health keeps her away: from a first day, which may be past if she attended no class since, to a last paused day, of any length. The end date moves by the paused days and the next plan follows. Bookings inside it are cancelled and returned, and so are the classes missed or cancelled late since its first day. It is not a Freeze and does not spend it. The Client and the Assistant see only that the plan is paused, never why; its note is for the Administrator and the Coordinator ([ADR-0017](./docs/adr/0017-pause-a-plan-for-health.md)).
_Avoid_: Medical freeze, long freeze, sick leave

**Courtesy Access**:
A hidden Plan an Administrator grants through a Bs 0 courtesy Payment, so a person can book without paying: the closed-test testers before launch (16 classes on fictitious Sessions) and the stores' review Accounts. It never counts as income or as a first Subscription ([ADR-0012](./docs/adr/0012-sales-controls-and-invoice-data.md)). It lets her book a Paid Evaluation at the studio price, never the included one, whatever its range (owner, 2026-11-27).
_Avoid_: Free plan, trial

**Class Type**:
The catalog definition of a kind of class — e.g. "Reformer Pilates", "Mat Pilates" — with a short client-facing description, a default capacity, and equipment needs. A Class Type has no duration: how long a class lasts belongs to each Session and Session Schedule ([ADR-0004](./docs/adr/0004-session-owns-its-duration.md)). Its name also tells which Equipment its Sessions use (Back Office, «Equipment Kind of a Class Type»).
_Avoid_: Class (when referring to the catalog entry)

**Session**:
A specific scheduled, bookable occurrence of a Class Type, at a given time and for its own duration, with an assigned Trainer and a capacity. A Trainer cannot lead overlapping Sessions, even at different Branches. Capacity defaults from the Class Type but can be overridden per Session (e.g. reduced because Equipment is out of service). Clients book Sessions, not Class Types. A Session is taught only if it reaches the Minimum Bookings; otherwise the system cancels it at the 3-hour check. An Administrator or a Coordinator can also cancel a Session that has Bookings, as a last resort when no substitute Trainer can cover it: every Booking on it is cancelled, each client's allowance unit is refunded even inside the Cancellation Window, and the clients are notified.
_Avoid_: Class (when referring to a specific occurrence)

**Minimum Bookings**:
The fewest confirmed Bookings a Session needs to be taught: 2, configurable in Studio Settings. A one-time check 3 hours before the start cancels a Session below it with the cause «minimum not met», returns the class to each booked client and tells them which Session it was, closes the Waitlist, and notifies the Trainer, who is paid nothing for it. When the Cancellation Window closes, the Session records how many Bookings it has, which is what the Trainer is paid on ([ADR-0007](./docs/adr/0007-minimum-bookings-replace-the-zero-booking-check.md)).
_Avoid_: Quorum, minimum attendance

**Session Schedule**:
An Administrator-defined weekly pattern for a Class Type, Branch, Trainer, time, duration, and normal capacity that generates concrete Sessions up to 30 days ahead. A change or an end takes effect from a selected date, today or later, also the first day of the pattern (the one it replaces then keeps no day), and updates only unbooked future Sessions; Sessions that already have Bookings remain unchanged unless an Administrator explicitly edits or cancels them.
_Avoid_: Recurring Session, schedule template

**Booking**:
A client's reserved spot in a Session, with its own status (booked / cancelled / rescheduled). Created by the client or by an Assistant on the client's behalf. Consumes one unit of the Subscription's allowance when created; Cancelling before the Cancellation Window refunds that unit back to the allowance (inside the window the unit stays spent), while Rescheduling does not — it's the same already-consumed unit moved to a different Session. When a Staff Member books or cancels for her, the client is told which Session it was.
_Avoid_: Reservation, registration

**Waitlist**:
The ordered queue of clients waiting for a spot in a Session that is at capacity. A client may join only before the Session enters its Cancellation Window, only with an active Subscription whose date range includes the Session, with no weekly limit. Joining consumes no allowance and does not require allowance to remain, so a client can sit on several Waitlists at once. When a spot frees, the first eligible client in the queue is promoted automatically into a real Booking — consuming one allowance unit at that moment — and notified. A client is skipped, but stays queued, if they can't take the spot: no allowance left, an expired Subscription, an existing Booking that overlaps the Session's time at any Branch, or a Guest Pass when only the last place is left (owner, 2026-12-23). Promotion runs until the Session starts, so a spot freed by a late cancellation is offered to the queue ([ADR-0016](./docs/adr/0016-no-weekly-cap-and-late-cancellation-deducts.md)). Entries that remain when the Session starts close without a notification. A Waitlist belongs to a Session only — Evaluations have none, and a freed Evaluation slot just becomes bookable again.
_Avoid_: Queue, standby, wait list

**Attendance**:
A record, set by the assigned Trainer once a Session starts (during it or after it; owner, 2026-11-03), of whether a Booking's client actually showed up (attended / no-show). The Trainer completes the whole roster in one save and may later correct it; no arbitrary correction deadline applies in the first release. Only exists once the Session has started. A client's class history is their Bookings with Attendance = attended; the admin web's client file also lists the no-shows. Purely a reporting record — it has no effect on the Subscription or its allowance, since the class was already consumed when the Booking was created.
_Avoid_: Check-in

**Cancellation Window**:
The period immediately before a Session's start time — 2.5 hours, kept in Studio Settings. Outside it, a cancellation returns the class to the plan. Inside it, the client may still cancel, but the class is deducted, the spot frees and the Waitlist is promoted; Reschedule is the other option ([ADR-0016](./docs/adr/0016-no-weekly-cap-and-late-cancellation-deducts.md)). The apps never call a cancellation «gratis».
_Avoid_: Grace period, cutoff, deadline

**Reschedule**:
The fallback operation available only inside the Cancellation Window, where cancelling deducts the class. Moves the Booking to a different same-day Session with capacity. Outside the Cancellation Window, changing a Booking is just Cancel + a new Booking.
_Avoid_: Change booking, swap

**Evaluation**:
A one-on-one appointment between a client and the Nutritionist, booked against the Nutritionist's published availability. Distinct from a Session: no Class Type, no capacity, single client. Bookable only with an active Subscription, a paid Plan or Courtesy Access, never a Guest Pass. A paid Subscription on a Plan of 90 days or more includes one Evaluation, to be used inside its date range; any other client pays for a Paid Evaluation ([ADR-0011](./docs/adr/0011-paid-evaluations.md)). Only the slots inside her Subscription's dates are offered for a new one. Neither consumes class allowance. An included Evaluation can be cancelled until the Cancellation Window (2.5 hours before its start); a later cancellation or a no-show counts the Evaluation as used. A confirmed Paid Evaluation cannot be cancelled: the client reschedules it until the same window before the original start, and the Payment stays with it (owner, 2026-10-29). A cancelled Evaluation's slot becomes bookable again; unlike a Session, it has no Waitlist. The client is reminded twice: 1 day before (skipped when booked less than a day ahead), and again 1 hour before. Booking closes at the same window. "First" versus "follow-up" is derived from the client's earlier Evaluations. The Nutritionist may cancel their own Evaluation, and an Administrator any Evaluation, at any time before its start; the client is notified, and an included Evaluation is not used up. A later Subscription expiry does not cancel a booked Evaluation. Assistants do not book or cancel Evaluations. Each Evaluation that was not cancelled, a no-show included, is a cost to the studio (Back Office).
_Avoid_: Appointment, session (when referring to a nutritionist evaluation)

**Paid Evaluation**:
An Evaluation paid for by a client whose Subscription does not include one: Bs 70 (Studio Settings), by QR in the app, as a Payment of its own with no Subscription. While its transfer Payment is pending the slot is held for 24 hours, then released if not confirmed.
_Avoid_: Consultation fee, nutrition plan

**Availability Block**:
A recurring weekly open time range the Nutritionist publishes (e.g. "Tuesdays 9am–1pm") from which the system generates concrete, fixed-length, individually bookable Evaluation slots up to 30 days ahead. A change takes effect from a selected future date and updates only unbooked future slots; an Evaluation that is already booked remains unchanged unless it is explicitly cancelled. Each block belongs to one Branch assigned to the Nutritionist; slots are 45 minutes, cut back-to-back from a start on a 15-minute grid. One Nutritionist's blocks and slots never overlap, even across Branches, but Evaluations do not use the Branch's studio room, so they may overlap its Sessions. Removing a block ends it from a chosen date, and losing the Branch assignment ends the Nutritionist's blocks there.
_Avoid_: Schedule, working hours

**Credit** (retired):
A money balance earned through the former Bs 60 referral reward. Nothing earns, reserves, or spends it any more ([ADR-0009](./docs/adr/0009-invite-a-friend-replaces-referral-credit.md)); its historical ledger rows stay.
_Avoid_: Discount, coupon, balance

**Referral Code**:
A short code each Client and each Trainer holds. A new Client who registers with one is attributed to its holder, and that attribution wins over the Acquisition Channel she picks. A Client's code is how she invites a friend (Guest Pass); a Trainer's code earns the Trainer a commission on the new Client's first Plan.
_Avoid_: Promo code, coupon

**Acquisition Channel**:
How a Client found the studio, asked at registration and at the front desk: Instagram, TikTok, Facebook, Google, a friend's recommendation, a Trainer, walking past the studio, or other. A Referral Code, when given, decides the attribution.
_Avoid_: Source, lead source

**Guest Pass**:
A friend's single free class, given once in her life, when she registers with a Client's Referral Code (in the app or at the front desk) and verifies her email, or activates the account the Assistant invited. It is for a Session with a free place that is not the last one, also when the place comes from the Waitlist: there a guest is skipped for the last place, keeps her position, and the next Client with a Plan gets it (owner, 2026-12-23). Each host with a paid Plan, in force or yet to start, may give the free classes a month that Studio Settings say, one unless the Administrator changes it, and each keeps the number it was promised under ([ADR-0025](./docs/adr/0025-an-invitation-keeps-the-number-it-was-made-under.md)). She may share her code with as many friends as she wants. An unverified registration does not spend that month. Cancelling that class in time lets her book another one under the same rules (owner, 2026-10-28). Every friend who uses the code, activates her account and buys her first Plan, with a Guest Pass or without one, wins the host one extra class, once, on her current real Subscription, or on her next one if she has none, never on the host's own Guest Pass ([ADR-0021](./docs/adr/0021-an-invitation-waits-for-the-hosts-plan.md)). A single class is no Plan. A Guest Pass is not a current Plan.
_Avoid_: Referral reward, free trial, invite (without the Guest Pass qualifier)

**Purchase Intent**:
A client's 24-hour commitment to the selected Plan, its Start Date, any Founder discount, and the resulting amount to pay before a transfer Payment exists. It grants no access and expires if the client does not submit a transfer receipt in time. Staff may close it earlier, so that she can pay at the desk (see [ADR-0020](./docs/adr/0020-close-a-purchase-she-left-unfinished.md)).
_Avoid_: Payment, cart, checkout session

**Branch**:
A physical studio location with a single studio room, so two Sessions at the same Branch never overlap in time — a Branch's schedule is one class after another. Every Branch uses Bolivia civil time rather than carrying its own time zone. Sessions, Evaluations/Availability Blocks, and staff assignments are scoped to a Branch. Plans and Subscriptions are studio-wide and not tied to a single Branch — a client's Subscription grants access at any Branch. A Branch may carry a Google Maps link and one or more WhatsApp numbers, each with an optional label, which the Client app shows in «El estudio». (See [ADR-0001](./docs/adr/0001-model-branch-as-first-class-entity.md).)
_Avoid_: Location, studio (when referring to a single site), site

**Review Branch**:
The hidden «Sede Revisión» Branch, marked `store_review`, where Apple's and Google's reviewers and the fictitious Clients («Ana Prueba»…) book, teach and hold Evaluations. Real Clients, the admin web, reports and pay never see it, and a reviewer sees only it; a hidden row answers as a missing one (AFT-039, [ADR-0114](../docs/adr/0114-wall-off-the-store-review-branch-in-every-prisma-client.md)).
_Avoid_: Test branch, demo studio

**Client**:
A studio customer who holds Subscriptions and creates Bookings/Evaluations. Has no home or default Branch — can book at any Branch. Account may be self-registered or created by an Assistant; an Assistant-created Account is activated by the Client through an emailed link rather than a staff-provided password. Carries an Acquisition Channel and, when relevant, the Referral Code she came with.
_Avoid_: Customer, member, user

**Staff Member**:
A person working for the studio, with exactly one Role (Trainer / Nutritionist / Assistant / Coordinator / Administrator) and a set of assigned Branches (all, implicitly, for Administrator and Coordinator). Assistants act on behalf of clients — Bookings, sales (cash and front-desk transfer receipts), registering new Clients, the Cash Close — at their assigned Branches (they may look up and read any Client, since Clients have no Branch, but may create, cancel, reschedule, or leave a Booking or Waitlist Entry only for Sessions at a Branch assigned to them); they can never change or void a sale. The Coordinator runs the studio's operation without seeing revenue or any total: the schedule, Sessions, Trainer swaps, cancelling a Session with Bookings, Client profiles and Bookings, Staff details, assigning a Trainer's Branches, the follow-up contact list, approving or rejecting Freezes, the Promotions carousel with its Referrals and Promotion Contacts, Feedback, Supply Withdrawals and Restocks, Equipment, the Evaluation agenda, and reading the studio rules, and selling a Plan (cash or front-desk transfer), with the amount of each sale (owner, 2026-12-10); but never revenue, the Cash Close, other people's pay, or costs; she reads her own pay ([ADR-0111](../docs/adr/0111-every-paid-staff-member-reads-her-own-pay.md)) and may register a new Client (owner, 2026-11-05). Every other Staff write stays with the Administrator (owner, 2026-10-28 and 2026-11-03; [ADR-0102](../docs/adr/0102-coordinator-role-without-money.md), [ADR-0108](../docs/adr/0108-widen-the-coordinator-role.md)). Administrators hold everything, including every money decision: confirming and voiding Payments, courtesies and class returns, and Campaigns; they also book, waitlist, cancel, and reschedule for a Client at every Branch. Trainers record Attendance for their own Sessions; the Nutritionist publishes Availability Blocks and holds Evaluations.
_Avoid_: User, employee, personal

**Payment**:
A record of how a sale is settled — a Plan or a Paid Evaluation — with a method (transfer / cash / courtesy; Credit-only on historical rows), a status (pending / confirmed / rejected / voided), the Plan's list price, any Founder discount, the Money Amount the client was asked to pay, and optional Invoice Data. A transfer Payment's receipt is uploaded by the client in the app or by an Assistant or the Coordinator at the front desk; it stays pending, granting nothing — the client sees «Pago en revisión» and cannot book with it — until an Administrator checks it against the money in the bank and confirms it, which starts the Subscription on its Start Date. If the receipt doesn't hold up, the Administrator rejects it with a short reason the client sees, and the client raises a new one. A push notification tells the Administrator one is waiting. A cash Payment is recorded by an Assistant or the Coordinator with the money in hand and is confirmed immediately; a courtesy Payment (Bs 0, Courtesy Access) is made only by an Administrator. A Payment can be raised while the current Subscription is still effective (Early Renewal). No one but an Administrator changes a sale: voiding it, with a reason, ends its Subscription, cancels its future Bookings, keeps the Attendance already taken, returns no money, and undoes what that sale granted (the Founder place, an unused Gift Class and invite reward, the included Evaluations, and the Waitlist Entries tied to that Subscription), each reversal audited ([ADR-0012](./docs/adr/0012-sales-controls-and-invoice-data.md)).
_Avoid_: Charge, transaction, completado (UI label for confirmed). The pending state reads «Pendiente» in the admin web, as follow-up 59 §2 settled.

**Observation**:
An Administrator's note on a confirmed Plan transfer whose money did not reach the bank, with a reason of up to 300 characters that the Client reads. The Payment stays confirmed and still counts as revenue. While the Observation is live, its Subscription is held: the end date and the days run as usual, the Client keeps and may cancel her Bookings, but she cannot book, join a Waitlist, be promoted, reschedule, or request a Freeze. She sends a new receipt for the same amount (a Regularization). Approving it ends the Observation; rejecting it keeps the hold. Voiding the sale ends it too ([ADR-0015](./docs/adr/0015-observe-a-confirmed-transfer-and-hold-its-subscription.md)). The apps say «Pago por regularizar», never «en pausa»: the days keep running, and «Pausa» is a Freeze (owner, 2026-12-22).
_Avoid_: Pause, Freeze, suspension (in the domain)

**Invoice Data**:
The tax identity a client wants on her invoice for a sale, a Plan or a Paid Evaluation — NIT or CI, and a name or business name — prefilled from her last sale and optional («Sin factura»). Invoices are issued outside the system; an Administrator marks a sale «Factura emitida», which records who and when, and can undo the mark, both audited. Closing her Account erases it from her sales, which keep the mark ([ADR-0097](../docs/adr/0097-erase-personal-data-when-a-client-account-closes.md)).
_Avoid_: Factura (the system issues none), receipt

**Promotion**:
Admin-managed carousel content (image, headline, description, display date range) shown to clients. Purely informational — carries no automatic pricing or discount effect.
_Avoid_: Offer, deal, coupon

**Promotion Contact**:
A former Client who, while closing their own Account, agreed to keep receiving the studio's promotions: their name, email, and phone as they were, and when they agreed. It has no link to the closed Client or Account, whose personal data is erased on closure (ADR-0097), and it records when the person asks to stop.
_Avoid_: Lead, subscriber, mailing list

**Promotions Consent**:
A live Client's agreement, given or withdrawn from Perfil, to receive the studio's promotions: when they agreed and when they stopped, one record per period (ADR-0098). The name, email, and phone come from the Client while it is open. Closing the Account ends it; if the Client ticks the closure box, the Promotion Contact keeps the consent's original time.
_Avoid_: Opt-in, subscription (a Subscription is a Plan's date range), marketing permission

**Studio Settings**:
The single versioned record of the studio's configurable rules: Cancellation Window, Minimum Bookings and the check's lead time, the Start Date limit, Founder places, discount, and gap, the Guest Pass rules, the tax rate, the Paid Evaluation price and the Nutritionist's fee, the renewal targets, and the Opening Date. Every change is audited with its old and new value; apps read the client-facing rules from it instead of hard-coding them ([ADR-0101](../docs/adr/0101-keep-studio-rules-in-studio-settings.md)).
_Avoid_: Config, constants, environment variables

**Opening Date**:
The day the studio opens, entered by the Administrator when known. Until there is one nobody books and no Plan is sold. It allows presale Start Dates and counts the months of operation for the Coordinator's renewal targets.
_Avoid_: Launch date (the apps' store launch is a different event)

**Studio Closure**:
Some days an Administrator closes a Branch, with the reason its Clients read: blockades, a holiday, repairs, or one that is typed. It cancels the classes and the Evaluations of those days in one step and tells each person once. When the days are given back, no Plan spends them ([ADR-0024](./docs/adr/0024-count-a-plan-in-the-days-the-studio-is-open.md)). People read «Cerrar días».
_Avoid_: Holiday (one of its reasons), Schedule pause (it stops one Session Schedule), Health Pause (it is one Client's)

**Lifecycle Message**:
One of the push and inbox messages a new Client receives, each sent once: the day after her first class, once she is marked attended (owner, 2026-12-23; before, day 2), and week 1, day 30, and day 90 after her first real Subscription starts. Her first class is the first one she booked and was not marked absent from.
_Avoid_: Drip, campaign

**Contact Alert**:
A Client flagged for a personal message on the «Para contactar» list: no Booking in 7 days, fewer than 2 classes by day 15, or fewer than 4 classes in her first 30 days. The Coordinator or an Administrator writes to her by WhatsApp by hand and marks her contacted.
_Avoid_: Churn alert, lead
