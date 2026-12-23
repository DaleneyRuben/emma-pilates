# Write sales one after another behind the founder lock

Status: accepted (2026-12-23). It refines [ADR-0056](./0056-use-serializable-transactions-selectively.md) for purchases, receipts and their confirmation. Everything else in ADR-0056 stands.

The presale rehearsal sent 40 purchases, 5 every 2 seconds, to an API with 4 database connections and about 40 ms to the database. Six failed and the median took 30 seconds. `pnpm measure:presale` repeats it: before this decision 9 of 40 failed, with a median of 24.2 seconds.

Three things added up:

- On tables of a few rows PostgreSQL reads whole pages, so it finds a Serializable conflict between almost any two sales, even of different Clients. Five tries were not enough.
- The founder lock was an advisory lock taken inside the transaction, after its snapshot. Whoever waited for it then read old data and had to start over.
- A purchase made 29 round trips, a front-desk cash sale 48, and the waiting ones held all the connections.

## Decision

- **Every write on a sale is one transaction that starts with the founder lock.** `createSaleTransaction` opens it, and its first statement is `LOCK TABLE booking.founder_memberships IN SHARE UPDATE EXCLUSIVE MODE`.
  - PostgreSQL takes no snapshot for `LOCK TABLE`, so whoever waited reads what the previous sale left.
  - The mode conflicts with itself and not with ordinary reads or writes.
  - It covers purchase intents, receipts, confirmations, rejections and front-desk sales, with or without a founder place.
- **A sale waits for its turn before it takes a connection.** At most two sales of one process are in a transaction: one works and the next waits for the lock. When no turn has passed for 10 seconds, the next sale goes ahead without waiting for the stuck one, one at a time.
  - Turns only save connections. A second API instance or a sale without a turn is still correct, because the lock and Serializable decide.
- **A sale is tried up to 20 times**, as racing Bookings are. Joining a Waitlist now is too.
- **A sale reads in fewer round trips.** The buyer's row, Subscriptions, open purchase and founder place come in one query (`lockBuyer`), and the settings and founder count in another (`readSaleRules`).

## Rejected

- **Read Committed for purchases.** Approving a pause does not lock the Client, so a pause and a purchase at once could leave a paid transfer that cannot be confirmed.
- **More tries alone.** It turns failures into longer waits and keeps the connections busy.
- **More connections or a larger database.** They cost memory or money and leave the conflicts in place.

## Consequences

- In the same measurement, with the 3 connections the API really has for sales (pg-boss keeps the fourth), no purchase fails, the median is 1.3 seconds, the slowest 2.2, and exactly 40 founder places are sold.
- Eighty purchases sent in the same instant all succeed too; the last one waits about 27 seconds.
- Sales no longer run in parallel. Twenty receipts sent in the same instant all succeed, but the last one waits about 19 seconds.
- A new command that writes a sale must use `createSaleTransaction`. Nothing slow may run inside it.
