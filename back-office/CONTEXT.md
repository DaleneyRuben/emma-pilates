# Back Office

Admin-only inventory, payroll, cash, equipment, and expense management for running the studio's business side — separate from the client-facing booking and membership system.

## Language

**Supply**:
A consumable item used to run a Branch's physical space (e.g. toilet paper, cleaning products) — not equipment or fixed assets. Scoped to a single Branch; each Branch tracks its own quantity on hand, counted in whole units and changed only by Withdrawals and Restocks. A quantity at or below its threshold shows a low-stock alert. A discontinued Supply is archived, never deleted, so its history stays.
_Avoid_: Insumo, Inventory item, Product

**Withdrawal**:
A logged record of taking units of a Supply out of a Branch's storage, decrementing its quantity on hand. Recorded explicitly by staff at the moment of taking the item — never inferred from periodic recounts. The basis for monthly consumption reports. Immutable once logged; it can never take the quantity on hand below zero.
_Avoid_: Consumption, Depósito, Stock movement

**Restock**:
A logged record of putting units of a Supply into a Branch's storage, incrementing its quantity on hand (UI: "Reposición"). It records units only, never money — paying for the supplies is an Expense if the Administrator records one. Immutable once logged, like a Withdrawal.
_Avoid_: Replenishment, Stock movement, Recount

**Salary Payment**:
A record that a Staff Member was paid — amount and date. For a Trainer, the Coordinator or the Nutritionist it is created when the Administrator approves their Pay Statement; for anyone else (the Assistant, cleaning) the Administrator logs it by hand. Unlike Supply and Expense, a Salary Payment is **not** scoped to a Branch: a Staff Member may be assigned several Branches and a single payment covers all their work. Narrowing payroll to a Branch therefore selects the Staff Members assigned to it, not the payments themselves — the same payment shows under every Branch its Staff Member works at — so a true per-Branch salary cost is not a figure the system can produce. Corrected to another person, it leaves the first one's Pay Statement unpaid again; corrected back, that statement is paid by it once more while it is still open.
_Avoid_: Salario, Payroll, Wage, Salary (as a rate)

**Pay Rate Rule**:
The dated rates a Pay Statement is calculated with ([ADR-0105](../docs/adr/0105-calculate-staff-pay-in-the-system.md)). For Trainers: Bs 65 per taught Session with up to 4 students, Bs 8 per student from the fifth — counted on the Bookings the Session held when its Cancellation Window closed, no-shows included — nothing for a Session cancelled for not reaching the Minimum Bookings (Bs 25 before 2026-12-09), half the rate for a Session nobody attended, nothing for one whose Attendance is not saved until it is, and 10 % of what each Client the Trainer brought actually paid for her first Plan. For the Coordinator: a Bs 3,500 base, Bs 50 per new Client on a 30-day Plan and Bs 80 on a 60- or 90-day Plan (none for the single class, Gift Classes, or Guest Passes, and none when a Trainer brought the Client), and a Bs 400 bonus when the month's renewal rate reaches its target (80 % in months 1–6 of operation, 85 % in months 7–12, 90 % after).
_Avoid_: Tarifa (in code), salary scale

**Pay Statement**:
A Trainer's, the Coordinator's or the Nutritionist's pay for a period, drafted by the system from the Pay Rate Rules with one line per item, approved by the Administrator, and then paid as a Salary Payment. Each Trainer has her own pay period: a day, a week, half a month, or a month; the Coordinator's is always a month; the Nutritionist has one statement per Evaluation ([ADR-0116](../docs/adr/0116-pay-each-trainer-by-her-own-pay-period.md)), and Sueldos names her while she holds Evaluations no amount pays. Two live statements of one Staff Member never overlap, so a class or a commission is never paid twice. A Trainer who changes Role keeps what she earned until that day, and a Coordinator earns nothing from before she began. A Trainer's and the Coordinator's draft is worked out again right before it is paid, so a sale voided since then pays no commission. A commission belongs to the period its Payment was confirmed in. Each Staff Member sees only her own statement in the Staff app ([ADR-0111](../docs/adr/0111-every-paid-staff-member-reads-her-own-pay.md)).
_Avoid_: Payslip, nómina (in code)

**Renewal Rate**:
The share of Clients whose real Plan ended in a month who bought another real Plan whose Payment was approved, on the Bolivia date, before that end or within 7 days after it, whatever Start Date she chose. Guest Passes, Courtesy Access, and other non-real Subscriptions are not renewals. The Coordinator's bonus and the KPIs use this one definition (owner, 2026-10-28).
_Avoid_: Retention (retention is measured at 90 days)

**Cash Close**:
The end-of-day count of a Branch's cash: the expected cash (the day's confirmed cash Payments there, up to the close, including a cash sale voided later, because no money is returned), the cash counted, the difference, and a note. If the expected cash changed since the count began, nothing is closed and it is counted again; who counts blind is told so without any amount. A voided cash sale stays in the expected cash and appears on its own line, «Ventas anuladas (efectivo en caja)»; if money is ever given back, the Administrator records it as an outflow (owner, 2026-10-28). One a day per Branch, made by an Assistant at her Branch or an Administrator, and never edited; a cash sale recorded after the close the same day shows as an adjustment. A past day with cash sales and no close is flagged. Only an Administrator sees the history.
_Avoid_: Arqueo (in code), shift close

**Cash Close Explanation**:
What the person at the front desk says happened when a Cash Close does not match: an answer chosen from a short list (one list when money is missing, another when there is money left over), or their own words. Correcting it adds a revision; the latest one counts and the earlier ones stay. A close with a note is not asked about.
_Avoid_: Justification, Note (the note is written before closing)

**Equipment**:
A numbered machine of a Branch — a reformer, a cadillac, or a mat — whose faults are logged as Equipment Issues. Its kind and number («Reformer 3») identify it within the Branch; an Administrator registers it and retires it (archived, never deleted, so its Issues stay). The mat area is registered as one Equipment per mat place, so mat Sessions are checked the same way as the machines. A piece of Equipment is **working** unless it is retired or has an open Equipment Issue marked out of service. Sessions whose capacity exceeds the working Equipment of their kind at their Branch are flagged on the schedule so someone lowers the capacity; the system never changes a capacity itself ([ADR-0106](../docs/adr/0106-log-equipment-faults.md)). A kind with no Equipment registered at the Branch is not checked.
_Avoid_: Asset, Machine (in code), Supply (a Supply is consumable)

**Equipment Kind of a Class Type**:
Which Equipment a Session uses is read from its Class Type's name (BKO-004): the first of the words «reformer», «cadillac», and «mat» found in it as a whole word, ignoring case and accents («Reformer Pilates» → reformer, «Mat Pilates» → mat). A Class Type whose name holds none of them («Pilates Prenatal») uses no counted Equipment and its Sessions are never flagged. Naming the Class Type is therefore how the Administrator links it to a kind; there is no separate setting.
_Avoid_: Equipment needs (that free-text field of the Class Type is a description for Clients and is not read)

**Equipment Issue**:
A fault reported on one piece of Equipment: when and by whom it was reported, a description, whether the machine is out of service, and, once fixed, when and by whom it was resolved. A Trainer reports it from a Session of her agenda, choosing among the Equipment of that Session's Branch; an Administrator may also record one. Only an Administrator resolves it (the Coordinator joins with IDN-009). A resolved Issue is kept as history and never reopened; a new fault is a new Issue.
_Avoid_: Ticket, Incident, Falla (in code)

**Cost Budget Line**:
The monthly amount budgeted for an expense line (rent, the Coordinator, the front desk, utilities, software, cleaning, the accountant, maintenance, advertising, supplies), plus a contingency of 10 % of their sum, compared with what was actually spent. The fee owed to the Nutritionist for each Evaluation not cancelled (Bs 50, also when the client misses it) is a cost too. Kept as data only: since 2026-12-23 the Break-even Point reads the month's real costs and no screen shows the budget.
_Avoid_: Forecast, target

**Recurring Expense**:
An Expense marked «Se repite cada mes» at one Branch, expected again every month after its first payment with the amount of the last one. Each payment is an ordinary Expense that also names the month it pays, which may differ from its date: Gastos and the month's goal count it in the month it pays, Informes › Dinero on its date. A month has at most one payment not voided. It ends from a month on; what was paid stays (owner, 2026-12-23).
_Avoid_: Subscription, Cost Budget Line

**Expense Category**:
An Administrator-managed label for grouping Expenses (e.g. "Mantenimiento," "Reparación"). The Administrator can add new categories at any time; every Expense references exactly one.
_Avoid_: Tag, free text

**Expense**:
A cost recorded by the Administrator for running a Branch (e.g. a repair or maintenance cost), with an amount, date, and Expense Category. Scoped to a single Branch, same as Supply.
_Avoid_: Gasto, Cost
