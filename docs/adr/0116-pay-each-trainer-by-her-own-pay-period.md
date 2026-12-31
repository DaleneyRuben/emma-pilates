# Pay each Trainer by her own pay period

Status: accepted (2026-12-17). It supersedes the drafting rules of [ADR-0109](./0109-pay-statements-for-any-period.md). It keeps ADR-0109's periods, its no-overlap constraint and its reading routes.

The owner approved design follow-ups 339, 339a and 339b and the migration proposal for AFT-026 and AFT-027 on 2026-12-17 («Aprobado»).

Under ADR-0109, the Administrator chose a period every time she drafted. In practice each Trainer is paid on a fixed rhythm: Mónica by day, Daniela by week, Andrea by quincena. The owner wants that rhythm set once, per person. She also changed the Nutritionist's pay: every Evaluation is paid, whatever its mark, and each one on its own.

## Decision

- **Every Trainer has a pay period.** It is Diario, Semanal (lunes–domingo), Quincenal (1–15 and 16–fin de mes) or Mensual.
  - It is chosen only on the admin web: when the Administrator creates an Instructora (Mensual by default, `payPeriod` on the create request), and later on her profile.
  - The Coordinator and the Assistant stay monthly. Other roles have no period, and the API refuses one (`pay_period_trainer_only`, `staff_pay_period_not_applicable`).
- **A change applies from her next period.**
  - The period in force runs out. A row then starts at the first start of the new kind on or after it ends.
  - The days between the old period's end and that start are paid as one short period of their own (Daniela's 1–6 dic).
  - Picking the period in force again withdraws a change that is still waiting.
  - `GET` and `PUT /v1/administrator/staff-members/:id/pay-period` read and change it. The change is audited as `staff_member.pay_period_changed`.
- **Drafting follows her periods, whoever asks.**
  - The hourly worker and `POST /v1/administrator/pay-statements/draft` both reconcile each Trainer to her own periods that overlap the window and have started.
  - An approved statement is never redrafted. The days of her period around it are drafted as their own parts.
  - A draft that is not one of those parts is withdrawn.
  - Sueldos keeps its month view and «Otro período» (`?from=&until=`), as the 339 boards draw them. Drafting from either reconciles each Trainer to her own periods instead of drafting the chosen dates.
- **A Nutritionist is paid per Evaluation.**
  - Each Evaluation she held, with «Asistió», «Faltó» or no mark, gets a statement of its own, `[day, day + 1)`, carrying its `evaluation_id`.
  - It can be approved on its day.
  - Marking it changes only how its line reads, not what it pays.
  - An Evaluation held in a month before her first amount has no statement: Sueldos names her in `withoutAmount` until the amount is set (audit of 2026-12-30, V12-5). An amount starts in the current month or later, except for those months, which had none: hers may start from the first of them (`owedSince`), and their statements are drafted at once.
- **A Trainer who changes Role keeps what she earned as one** (audit of 2026-12-30, V03-02 and V03-03). The audit record of each change of Role is its only history.
  - The classes and commissions of her days as a Trainer, the day of the change included, stay a Trainer's statement, payable the day after.
  - No rule says yet what the new Role's base pays of a month shared by two Roles, so Sueldos drafts nothing for it while that month holds her classes. Finanzas still counts that base for the uncovered days as an expected cost.
  - A Coordinator is paid from the month she began. In that month she earns only the new Clients and the renewals from her first day on.
  - Still open: an unpaid month of a Coordinator or an Assistant who then changes Role is redrafted by her new Role. Pay it before the change.
- **When a statement can be paid.** A Trainer's statement is payable the day after its period ends (`approvableOn`); the Coordinator's keeps her seven days after the month.
  - A statement with a class still missing its Attendance, or in review, is not payable.
  - Sueldos then lists it in «Más adelante», with the periods still running. «Se paga más adelante» on the web adds up that same list.
- **Notices** follow the owner's rule from 339b: a title of about 40 characters, a body of at most about 60.
  - The Administrator gets one `salaries_due` at 09:00 for what became payable that day: «Sueldos por pagar · Bs 880», «Mónica, Daniela y Gabriela ya se pueden pagar».
  - For a period that a missing Attendance holds, she gets `salary_held`: «Andrea Suárez · 1–15 dic», «Sueldo sin revisar · falta 1 asistencia». The Trainer gets `salary_attendance_missing`: «Falta la asistencia de Reformer (mar 15 dic)», «Guárdala para revisar tu quincena.»
  - The paid notice names the period: «Te pagamos Bs 650 por la semana 7–13 dic.» An Evaluation's reads «Te pagamos Bs 50 por una evaluación.», «Mariana Peña, mié 16 dic.»
- **One label for every surface.** `PayStatementDto.periodLabel` reads «Miércoles 16 dic», «Semana 7–13 dic», «1–15 dic», «Diciembre» or «Evaluación · Mariana Peña».
- **«Lo que ganaste por mes»** is read from her statements; nothing new is stored.
  - It is served by `GET /v1/staff-members/current/earnings?month=YYYY-MM` and `…/earnings/months`.
  - A month counts the lines dated in it, so a week that crosses two months is split by class date.
  - «Pagado» is the part whose statements are paid.
  - The Coordinator's bonus reads «Por calcular» until her statement can be approved.

## Schema

Migration `20261218120000_staff_pay_periods` adds:

- `back_office.staff_pay_periods`, with `staff_member_id`, `period` (enum `StaffPayPeriodKind`: `DAILY`, `WEEKLY`, `SEMIMONTHLY`, `MONTHLY`), `effective_from`, `created_by_account_id`, timestamps and `deleted_at`.
  - The partial unique index `staff_pay_periods_member_from_key` allows one live row per member and day.
  - Each live Trainer is seeded with `MONTHLY` from the month she was created.
- `pay_statements.evaluation_id`. The CHECK `pay_statements_evaluation_one_day` keeps such a statement to one day, and the partial unique index `pay_statements_evaluation_live_key` allows one live statement per Evaluation.
- ADR-0109's no-overlap `EXCLUDE`, re-created for period statements only (`evaluation_id IS NULL`).
- A second `EXCLUDE`, `pay_statements_evaluation_outside_periods`, which keeps an Evaluation's statement from overlapping a period statement of the same person.

Prisma cannot model the exclusion constraints, so they live only in the migration's SQL, as in ADR-0109.

## Consequences

- The released Staff app keeps working. `month` is still filled, and the new fields (`periodLabel`, `evaluationId`, `missingAttendance`) are optional.
- A Trainer's period rows are history. A change soft-deletes only the rows that have not started ([ADR-0086](./0086-soft-delete-every-database-row.md)).
- ADR-0109's rule that the worker skips a month holding a shorter statement no longer applies. Neither does the Administrator's ad-hoc period: both reconcile to her own periods.
