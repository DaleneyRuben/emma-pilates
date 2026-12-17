# Production reset and go-live (REL-019, REL-018)

The owner decided on 2026-12-17 to reset production now, then rebuild the
store-review Accounts in the hidden «Sede Revisión» (AFT-040). The reset is the
one exception to soft deletion, because nothing real exists on production yet,
and it is never repeated once real Clients use it.

## REL-019 · The reset

Production held only test data until the stores approved the apps, so it is
emptied once, by the Run Script `20261217-production-reset`
([run-script.md](../runbooks/run-script.md)). This is the **one exception to
soft deletion**: every other change to production data is a soft delete, and
the reset is never repeated once real Clients use the studio. The script stops
working on its own after 31 January 2027 (`reset_expired`); a later reset
would need a new, reviewed script.

### What it empties, keeps and restores

Tables come from the live catalog when it runs, so a table a later migration
adds is emptied too.

| Emptied | Kept as they are | Restored to the migration rows |
| --- | --- | --- |
| Every table of the `booking`, `back_office`, `studio` and `system` schemas: Accounts, Clients, Staff, Branches, Plans, Sessions, Bookings, Payments, the Credit ledger, audit records, images' rows, notifications, staff salaries, referral codes, acquisitions, the `studio` report facts… | `public._prisma_migrations` (the schema stays), `system.script_runs` (the Run Script record, this run's row included), `back_office.pay_rate_rules` (the two Trainer pay rules the migrations insert; the app never writes it and it names nobody) | `booking.studio_settings_versions`: only version 1, the defaults the migration inserts (later versions were saved by test Administrators) |
| pg-boss's `job`, `job_dependency`, `queue_stats` and `warning` | pg-boss's `queue`, `schedule`, `subscription`, `version` and `bam`: the worker's own configuration | `back_office.equipment_types`: Reformer, Cadillac and Mat, as the migration inserts them (test Administrators added, renamed or archived types) |

`staff_salaries`, `referral_codes` and `client_acquisitions` also get rows from
migrations, but those rows belong to the test Staff and Clients, so they go.
Acquisition channels are an enum and stay.

### Safety

- Param `confirmation` must be exactly `VACIAR PRODUCCION EMMA` (capitals, no
  accent, no spaces around it). Anything else stops with
  `confirmation_mismatch` before any read of the data, on a dry run too.
- It runs only on the database `emma` (production) or a disposable
  `pilates_test_*` one. Staging (`emma_staging`, or a job with
  `ERROR_REPORTING_ENVIRONMENT=staging`) and every other database refuse.
- Everything happens in one transaction. The triggers that refuse TRUNCATE
  (Credit ledger, Payments, Purchase Intents, Referrals, evaluations,
  availability, Studio Settings, audit records) are switched off by name
  inside it and back on before it commits; the run fails if any is not as it
  was. There is no `CASCADE`: a foreign key from a table outside the reset
  makes the TRUNCATE fail and nothing changes. A lock it waits on for more than
  30 seconds also fails the run with nothing changed; run it again.
- The API and worker keep running. Everyone is signed out, since their
  sessions are gone.

### The procedure

Before anything else, confirm the last daily dump finished and note its name:
it is the only copy of the test data and expires with the 30-day `daily/` rule.

1. **Release.** The pull request that carries the script is merged and
   production is released (**Release Production**), so the `migrate` job runs
   an image that has it.
2. **Dry run.** GitHub → Actions → **Run Script** → `main`, environment
   `production`, script `20261217-production-reset`, params
   `{"confirmation": "VACIAR PRODUCCION EMMA"}`, **Dry run** ticked. In the
   Northflank log of the `migrate` run, read:
   - `production_reset_target` with `"database": "emma"`;
   - one `production_reset_table` line per table: `action` (`empty`, `keep`,
     `restore`), `rowsNow` and `rowsAfter`;
   - `production_reset_kept`: Studio Settings version 1, the two pay rules,
     and Reformer, Cadillac, Mat;
   - `production_reset_images`: how many image rows exist;
   - `production_reset_schema_skipped` lines, if any: a schema the reset does
     not know. Stop and ask before going on.
3. **Real run.** The same, with **Dry run** unticked. It ends with
   `production_reset_done` and `script_success`. A failure changed nothing:
   read `script_failed` and run it again once the cause is fixed.
4. **Images.** Cloudflare → R2 → `emma-pilates-prod-images` → delete every
   object (receipts and profile photos; their rows are gone). The job has no
   R2 keys, so this step is by hand.
5. **First Administrator.** Run the
   [first-Administrator bootstrap](../runbooks/first-administrator-bootstrap.md)
   from the production `api` shell with the owner's email and name, and open
   the Activation Link to set her password.
6. **Store-review Accounts.** Run Script `20261031-store-review-accounts` with
   params `{}` and **Force rerun** (its earlier run is still recorded as a
   success), a dry run first. It needs the active Administrator from step 5.
   Copy the three passwords from the `store_review_account_ready` lines.
7. **Store logins.** Paste the Client and Staff reviewer logins into Play
   Console → App content → Sign in details (both apps) and App Store
   Connect's review notes. Nowhere else.

After the reset, check:

- The admin web shows no Client, no Payment, and no Session.
- A tester's old login is refused.
- A new registration works end to end.
- The backup heartbeat stays green.

## REL-018 · Go-live, from the empty production

1. Load the eight Plans of the decisions document, table 2.1, and hide the old
   monthly ones. REL-018 loads them; no item before it does.
2. Load the weekly schedule from the admin web: 6 classes Monday to Friday, 3
   on Saturday.
3. Invite the Staff: the Trainers with their personal codes, the Assistant,
   the Coordinator, and the Nutritionist with her availability.
4. Enter the Studio Settings values and the Opening Date.
5. Promote the release and open the presale, which offers the Opening Date as
   a Start Date (BKM-006).
