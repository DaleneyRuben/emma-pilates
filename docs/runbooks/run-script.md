# Run Script (REL-016)

One-off scripts against staging or production, after TurboTenant's Run
Script workflow: reviewed in a pull request, started by hand from GitHub,
recorded in the database, and never run twice by accident.

## How it works

- Scripts live in `apps/backend/src/script-runner/scripts/`, one file each,
  listed in `scripts/index.ts` under a name that starts with the date it was
  written (`20261031-store-review-accounts`). A script is a
  `ScriptDefinition`: optional `requiredParams` and an async `run(context)`
  that gets Prisma, the params, `dryRun`, `now`, and `log`. A dry run must
  write nothing. When the job carries the secret group's three
  `AUTHENTICATION_*` keys, the context also has `authenticationEmail`
  (pg-boss, the email digest, and the link cipher), so a script can queue the
  Activation Link email the API queues; the keys have no local default here.
- The **Run Script** workflow (`.github/workflows/run-script.yml`) starts a
  run of Northflank's `migrate` job with the command
  `node dist/src/script-runner-main.js <name> …`. The free allowance has no
  job slot left, so the script borrows `migrate` for that run only; the job
  keeps `prisma migrate deploy` for the next release. GitHub holds only the
  Northflank token, never a database credential.
- The job runs the image of the **last release** of that environment, so a
  script runs only after the release that carries it.
- Every run is a row in `system.script_runs`: params, dry run, the GitHub run
  link, outcome, and error. A script that succeeded is refused
  (`already_succeeded`) unless the run is forced; one still marked running
  for less than two hours is refused (`already_running`). Dry runs are
  recorded but never count.
- The dispatch refuses while the `migrate` job has a run that has not ended,
  so a script never starts beside a release's migration. It has its own
  concurrency group, since joining the release's would cancel a release
  waiting there. Do not start a release while a script runs.
- The workflow waits 30 minutes for the run. If it stops waiting (or is
  cancelled), the run keeps going in Northflank: check it there before
  releasing or running anything else.
- Anyone with write access to the repository could dispatch an edited copy
  of the workflow from a branch with the production token, since GitHub
  environments with protection rules need a paid plan for a private
  repository. Today the owner is the only one with write access.

## Running a script

1. Merge the pull request that adds the script, and release it (staging
   releases itself; production by **Release Production**).
2. GitHub → **Actions** → **Run Script** → **Run workflow**. Pick `main` in
   «Use workflow from» (production refuses any other branch).
3. Choose the environment, type the script name, and the params as a JSON
   object. Tick **Dry run** first.
4. Open the job run in Northflank (team `emma-pilates` or
   `emma-pilates-staging` → project `default` → job `migrate` → Runs). The
   GitHub summary names it. Its log holds the script's JSON lines.
5. If the dry run reads right, run it again without **Dry run**.
6. **Force rerun** only when a script must run again on purpose, such as the
   store-review Accounts after the production reset.

The job's log is the only place a script's output lands. Northflank keeps it
for 30 days.

## Store-review Accounts (`20261031-store-review-accounts`)

Builds everything Apple's and Google's reviewers see, in one run and with no
manual step (AFT-039, [ADR-0114](../adr/0114-wall-off-the-store-review-branch-in-every-prisma-client.md)):

- the hidden «Sede Revisión» Branch, marked `store_review`. The admin web,
  reports, finance and pay never show it, and real Clients cannot see or book
  it by any path;
- three verified Accounts marked `store_review` and assigned only to that
  Branch: the Client `revision-tiendas@`, the Trainer `revision-staff@` and
  the Nutritionist `revision-nutricion@` (all `@emmapilatesstudio.com`, all
  named «Revisión tienda»). The Client holds a «Plan de cortesía» of 16
  classes (REL-011) until `endsOn` (default: 90 days), granted in the name of
  the oldest active Administrator;
- the Trainer's weekly schedule (09:00, 18:00 and 19:00, Monday to Saturday)
  and the Nutritionist's availability (10:00 to 12:00, Monday to Saturday),
  made through the same services the admin web uses;
- eight fictitious Clients («Ana Prueba», «Lucía Demo»…) on
  `@revision.invalid` emails, with no password, each with a test Plan; they
  book 2 to 4 places of every class the Booking Window opens and one
  evaluation a day, always leaving free places.

The worker's hourly `store_review_upkeep` job keeps the next 14 days of
review classes and evaluation slots, books the fictitious Clients into the
days the Booking Window opens, and tops up or renews the reviewer's courtesy
Plan, so nothing needs doing between reviews.

Params: none. Optionally `clientEmail`, `trainerEmail`, `nutritionistEmail`
(the defaults above) and `"endsOn": "2027-01-31"`.

Each run gives the three Accounts new passwords and logs them once, in
`store_review_account_ready` lines; copy them into Play Console → App content
→ Sign in details and App Store Connect's review notes, never anywhere else.
A rerun (Force rerun) reuses the Branch, the Accounts, the schedule and the
fictitious Clients, keeps a courtesy Plan that is still active
(`store_review_plan_already_active`) and recreates an Account a reviewer
closed. The other lines are `store_review_branch`, `store_review_schedule`,
`store_review_availability`, `store_review_fictitious_clients` and
`store_review_agenda` (classes, slots and bookings added). A rerun also
renames Accounts made under the old «Revisión Google Play», and the
reviewer's courtesy Subscription and the hidden Plan still called «Acceso de
prueba» (granted before 2026-11-22), to «Plan de cortesía», with a
`store_review_plan_renamed` line; the old Bs 0 Payment keeps its name, and
the production reset (REL-019) clears it.

The script refuses an email that belongs to any Account it did not mark
(`email_taken`), so a real person's Account is never taken over; one email
for two Accounts (`emails_equal`); an email that is not one
(`email_invalid`); and a production with no active Administrator
(`administrator_missing`). A dry run logs `store_review_dry_run` and writes
nothing.

## Production reset (`20261217-production-reset`)

Empties production's test data once, before the first real Client (REL-019).
Param `confirmation` must be exactly `VACIAR PRODUCCION EMMA`; it refuses on
staging and on any database but `emma` or a disposable `pilates_test_*` one,
and after 31 January 2027. What it empties, keeps and restores, and the whole
procedure (dry run, real run, images, bootstrap, store-review Accounts, store
logins), are in [production-reset.md](../store/production-reset.md).

## Android closed-test studio (`20261120-android-test-studio`)

Makes production, which holds no real Clients and is reset after the Google
Play closed test, look like the open studio. Every write goes through the
service the admin web or the Staff app uses, so audits, invariants, and the
Activation Link emails are the product's own. It never sets or prints a
password, a token, or a link.

What it makes, skipping whatever already exists:

1. **Administrator** `emmapilatesstudio@gmail.com` («Emma Pilates Studio»
   unless `administratorName` says otherwise), pending with the 7-day
   Activation Link email. While no Administrator has activated it is the
   [bootstrap](./first-administrator-bootstrap.md) (`administrator_bootstrap.created`);
   once one has, she invites the address as a «Nuevo miembro» and every
   other write is in her name.
2. **Branch** «Achumani», Avenida Manuel Victor Garcia Lanza Nro 80.
3. **Class Types** «Reformer», «Mat Pilates», and «Cadillac», 8 places each.
4. **Plans**: the eight of [decisions](../decisiones-emma-pilates.md) §2.1,
   in that order, with the recommended weekly classes of the 60- and 90-day Plans.
5. **Staff**, invited like «Nuevo miembro», each with an Activation Link
   email: `emmapilatesstudio+instructora1@gmail.com` and `+instructora2`
   (Trainers), `+asistente` (Assistant), `+coordinadora` (Coordinator, every
   Branch), `+nutricionista` (Nutritionist), all at Achumani. Names are
   «Instructora 1», «Instructora 2», «Asistente», «Coordinadora», and
   «Nutricionista» (before 2026-11-22 they ended in «(prueba)»: rename those
   on the admin web, see [After the test](#after-the-test)), phones the placeholders
   `+591 70000001` to `+591 70000005`, unless `staff` gives them. The
   Nutritionist publishes Monday to Saturday, 10:00 to 12:00. Pay rates and
   the evaluation price (Bs 70, Bs 50 to her) are the migrations' defaults;
   the `android_test_studio_rules` line says whether they still match the
   decisions (`matchesDecisions`).
6. **Week**: open-ended weekly series at Achumani every day at 09:00, 10:00,
   11:00, 16:00, 17:00, 18:00, 19:00, and 20:00 (60 minutes, 8 places), from
   the run's day, rotating the three Class Types and the two Trainers,
   published like «Publicar semana». A day and hour the Branch already runs is
   left alone.
7. **Minimum of Bookings** lowered from 2 to 1 for the test. The
   `android_test_minimum_bookings` line keeps the `previous` value.
8. **Clients**: each one in `clients` is invited like the Staff app's «Crear
   clienta nueva» (Activation Link email, 7 days). With
   `courtesyAccessEndsOn`, each also gets Courtesy Access (REL-011: the
   hidden Bs 0 «Plan de cortesía» of 16 classes, until that date, at
   most a year away) so she can book. The product has no way to give a
   catalog Plan without a payment, so there is no `giftPlan`: a cash sale
   would count as income.

That is 6 emails for the studio and one per Client, about 20 in all, inside
Resend's 100 a day.

### Params

All optional. The testers' data goes only in the workflow's params (kept in
`system.script_runs` and the GitHub run), never in the repository:

```json
{
  "administratorName": "Emma Pilates Studio",
  "staff": {
    "instructora1": { "name": "Ana Pérez", "phone": "71234567" },
    "nutricionista": { "name": "Carla Rojas" }
  },
  "clients": [
    { "email": "tester1@example.com", "name": "Tester Uno", "phone": "70000011" },
    { "email": "tester2@example.com", "name": "Tester Dos", "phone": "+591 60000012" }
  ],
  "courtesyAccessEndsOn": "2027-01-31"
}
```

`staff` takes the keys `instructora1`, `instructora2`, `asistente`,
`coordinadora`, and `nutricionista`, each with an optional `name` and
`phone`; a name or phone only applies to a member the run creates. A
`clients` entry needs all three fields and a Bolivian or international
mobile; at most 20 per run. An unknown param (`param_unknown: …`), an
invalid entry, or a tester address held by a Staff Member
(`client_email_taken`), or a studio address held by another kind of Account
(`administrator_email_taken`, `staff_email_taken: …`) is refused before
anything is written.

### Running it

1. The `migrate` job must carry the secret group's
   `AUTHENTICATION_EMAIL_DIGEST_KEY`, `AUTHENTICATION_LINK_ENCRYPTION_KEY`, and
   `AUTHENTICATION_LINK_ENCRYPTION_KEY_ID`, the values the API and worker
   use; without them the script stops with `authentication_keys_missing`,
   on a dry run too, and with only some of them the runner stops before it
   records the run. The `worker` must be running to deliver the emails.
   If an Administrator with another email was bootstrapped and has not
   activated, the bootstrap refuses (`BootstrapPendingForAnotherEmailError`)
   before anything is written: she activates first, and the studio's address
   is then invited in her name.
2. **Dry run first**, with the params. Every step logs one
   `android_test_*` line with `action` (`bootstrap`, `invite`, `create`,
   `publish`, `lower`, `grant`, or `exists`, `keep`), and
   `android_test_studio_done` counts the emails it would queue.
3. Run it without **Dry run**. The studio can go first with `{}` and the
   testers later: a second run needs **Force rerun** (the first succeeded),
   skips everything that exists, and only invites the Clients it has not
   seen and gives them Courtesy Access. An existing Client is never sent
   another email.

### When an email does not arrive

- **Staff Member**: admin web › **Personal** › the pending member ›
  **Reenviar enlace**.
- **Client**: Staff app › **Buscar cliente** › her overview › **Cuenta
  pendiente de activación** › **Reenviar enlace**.
- **The studio's Administrator**: if another Administrator invited her,
  **Personal** › **Reenviar enlace** as above. If she was bootstrapped, rerun the
  [bootstrap](./first-administrator-bootstrap.md) with the same email, or
  print a still-queued link from the `api` shell
  («Read the link from the shell»). That command prints one queued
  Activation Link, whichever Account it belongs to, so use it only while
  nothing else is queued.

A link lasts 7 days; the pending Account 30.

### After the test

Until the reset, rename the five staff Accounts of a run made before
2026-11-22, because Trainer names show on every class a reviewer sees: admin
web › **Equipo** › each «… (prueba)» member › edit the name (the real person's
name, or the default without «(prueba)») › save.

Restore the minimum of Bookings: admin web › **Reglas del estudio** ›
**Mínimo de reservas por clase** › 2 › **Guardar cambios** (the `previous`
value of the run's `android_test_minimum_bookings` line). The rest goes with
the production reset.

## Testers to «Trimestral 36 clases» (`20261127-testers-quarterly-plan`)

Owner, 2026-11-27: every Client whose Plan in force is «Plan de cortesía»
(or the older «Acceso de prueba»), the store review Account included, moves
to a cash «Trimestral 36 clases» and loses the courtesy extra classes. On the
free Plan her referral code stays inactive (Walkthrough n.º 22) and the
nutrition evaluation is paid; on the quarterly Plan both work as for any
buyer. For each tester, in the oldest active Administrator's name:

1. **Sale**: the real cash sale («Efectivo») of «Trimestral 36 clases» from
   today, at the Branch named. It ends the courtesy Subscription the day
   before (it stays in her history) and sends «Pago confirmado».
2. **Courtesy extras**: then a negative «courtesy» adjustment, as «Ajustar
   clases» on the admin web makes, for the courtesy extras still unspent
   (never more than the net she can spend). The grant stays in her history.

The sale goes first, so one it refuses leaves her as she was. If a run stops
between the two, the next run finds her paying with courtesy extras still
live and only removes them.

What the sale does as for any first real buyer, which the owner should know:

- while founder places are free, each tester takes one, with the founder
  discount on this and later Plans; once they are gone, she gets the
  new-Client gift class instead (each `moved` line logs `amountDueCentavos`
  and `discountCentavos`);
- each sale is cash collected at that Branch today, so the day's cash close
  there expects it, and revenue counts it.

The production reset (REL-019) clears all of it.

Every Client gets one `testers_quarterly_plan_client` line (name, email,
courtesy Plan and its end, `action`):

- `move` (dry run) with `extrasToRemove`, `startsOn`, and
  `afterBookedClassOn` (the class her start waits for, or null); `moved`
  with `extrasRemoved`, `paymentId`, and the amount;
- `remove_extras` (dry run) / `extras_removed`: she already pays and only
  her leftover courtesy extras go;
- `skip` / `paid_plan`: she already holds a paid Plan, in force or queued,
  so a rerun changes nobody twice;
- `blocked`, before anything of hers is written, with a `reason`:
  - `booked_class` with `lastBookedOn`: the sale never starts a paid Plan on
    or before a class the courtesy Plan holds (FIX-019). Rerun with
    `"afterBookedClass": true` to start her Plan the day after that class;
    her bookings are not touched;
  - `start_date_out_of_window` with `startsOn`: that day is past the Start
    Date limit (Studio Settings);
  - `purchase_intent_open_exists`, `payment_pending_exists`,
    `future_subscription_exists`: what the sale refuses;
- `failed` with the sale's refusal `code`, for anything not foreseen.

`testers_quarterly_plan_done` counts them. A real run with anyone `blocked`
or `failed` ends `testers_left`, so the run is recorded failed and can run
again without **Force rerun**; whoever moved is skipped.

Params, all optional: `{"branch": "Achumani", "afterBookedClass": true}`.
`branch` is needed only when the studio has more than one (`branch_required`,
`branch_missing`). The run stops before writing with `plan_missing` when no
visible, priced «Trimestral 36 clases» exists, and `administrator_missing`
without an active Administrator. The owner chose `afterBookedClass: true`
for the testers (2026-11-27).
