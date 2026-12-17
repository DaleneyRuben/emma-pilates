# Wall off the store-review Branch in every Prisma client

Status: accepted (2026-12-16); the owner chose a hidden «Sede Revisión» Branch, option A (the admin web never shows it, with no filter), for AFT-039

Apple's and Google's reviewers sign in with real Accounts on production (REL-016). After the production reset (REL-019) those Accounts must not share classes with real Clients, and nothing they do may reach income, finance, payroll, KPIs, studio facts, commissions, the gift class, founders or invite rewards. Before AFT-039 the only seam was a `storeReview` exclusion in `real-plan-sale.ts` and `month-facts.ts`, waiting for a mark.

## Options

1. **A `storeReview` condition in every read and command that needs it.** Hundreds of queries, and each new query forgets it once. Rejected.
2. **A separate database or schema for the reviewers.** The apps would need a second API, and the stores review the production API. Rejected.
3. **One wall in the Prisma client, scoped per request** (chosen).

## Decision

- `Branch.storeReview` marks the review Branch (`booking.branches.store_review`, at most one true by a partial unique index). `Account.storeReview` already marks the reviewer Accounts and the fictitious Clients.
- Every request, worker pass and script runs in a store-review scope held in `AsyncLocalStorage` (`src/database/store-review-scope.ts`):
  - `real`, the default: the review Branch, its rows and the store-review Accounts do not exist;
  - `review`: only them. The principal resolver narrows a request to it when the Account is marked;
  - `all`: no wall, only for the seed script, its upkeep job and the worker jobs that serve both sides (expiring holds and Purchase Intents, class, evaluation and attendance reminders, closing the waitlists of started classes).
- `createDatabasePrisma` returns a client extended by `isolateStoreReview` (`src/database/store-review-isolation.ts`): find, count, aggregate, groupBy and update operations get a per-model condition (the Branch, its Sessions, schedules, blocks and slots; Bookings, waitlists and attendance through the Session; Clients and Staff Members through their Account; and every Client- or Staff-owned row through its owner). The API, the worker and the script runner all build their client there, so no caller can forget it.
- A hidden row answers exactly as a missing one: the same not-found, the same empty list.
- Raw SQL is outside the extension. Reports, studio facts and the administrator lists that use it add `realClientSql` / `realBranchSql` (`src/database/store-review-sql.ts`); `real-plan-sale.ts` keeps its existing seam and now reads the mark.
- A notification that would cross the wall is dropped where it is stored, so a reviewer's receipt never rings the Administrators.
- The other worker sweeps run in the real scope. The hourly `store_review_upkeep` job keeps the review Branch 14 days ahead in the review scope, with the same materializers and the Client's own booking commands.

## Consequences

- Nested `include`s are not filtered: a query that starts from a visible row and includes its children sees all of them. Every relation from a real row to a review row is across the wall by construction (a real Client never books a review Session), so this holds as long as the wall stops the first write.
- A new model owned by a Client, a Staff Member, a Branch or a Session must join the filters map; the typed map and the isolation integration tests are where that shows.
- A new raw-SQL report must add the SQL helpers itself.
- A raw-SQL worker job that runs on both sides (the attendance reminders) uses `scopedBranchSql`, which follows the current scope.
- The review staff are a Trainer and a Nutritionist only. Attendance records, arrivals, Branch assignments, expenses, equipment, supplies and payment invoices are not walled, because no review Account can write them today; a review Coordinator or Assistant would need them in the filters map first.
- The seed and the upkeep act in the name of the oldest active Administrator, so their audit records (the courtesy grant, top-ups, the schedule) carry that name. No screen lists audit records today.
- Rows made before the wall break the rule that nothing relates a real row to a review row. On production the REL-016 reviewer Trainer taught, and the reviewer Client booked, classes in real Branches. The first hour after the release (2026-12-17) the `trainer_pay_draft` job's raw lock saw the Trainer's existing draft and the walled read after it did not (P2025), so no one after her was drafted and the worker heartbeat went silent. Three seams now hold whatever such rows remain, and stay after the production reset (REL-019) removes them:
  - `replaceDraft` skips a Staff Member the current scope cannot see before it locks anything (the worker, the Administrator's redraft and the attendance redrafts alike).
  - `restoreBookedClass` and `moveConsumptionToBooking` run across the wall: a Booking passes it by its Session's Branch but the Plan by its Client's Account, and the class always goes back to the Booking's own owner (the minimum-bookings sweep, the Administrator's and the front desk's cancellations; the reschedule move is defensive).
  - Raw SQL that limits rows before a walled read adds the wall itself (the Assistant's Client search, like the Administrator's list), so a hidden row never takes a slot.
- Past review Sessions are never closed or marked for attendance; they stay as the reviewer's history and never reach pay statements.
