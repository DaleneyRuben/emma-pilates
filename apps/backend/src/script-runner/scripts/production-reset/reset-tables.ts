import type { Prisma } from '../../../generated/prisma/client';

// REL-019: what the production reset empties, keeps, and restores. The
// tables come from the live catalog when the script runs, so a table a later
// migration adds is emptied without editing this file; the reset-guard spec
// checks that these schemas are the ones schema.prisma declares.
export const emptiedSchemas = [
  'back_office',
  'booking',
  'studio',
  'system',
] as const;

// pg-boss keeps its jobs here; its queues, schedules, subscriptions, version
// and migration marks (`queue`, `schedule`, `subscription`, `version`,
// `bam`) are the worker's own configuration and stay.
const pgBossJobTables = ['job', 'job_dependency', 'queue_stats', 'warning'];

export type TableAction = 'empty' | 'restore' | 'keep';

// Every other table of the four schemas is emptied:
// - `system.script_runs` is the Run Script record, this run's row included.
// - `back_office.pay_rate_rules` holds only the two Trainer pay rules the
//   migrations insert; the app never writes it and it names nobody.
// - `booking.studio_settings_versions` keeps version 1, the defaults the
//   migration inserts (append-only, so unchanged since); later versions were
//   saved by test Administrators and point at their Accounts.
// - `back_office.equipment_types` goes back to the migration's Reformer,
//   Cadillac and Mat: test Administrators added, renamed or archived types.
const actions: Record<string, TableAction> = {
  'system.script_runs': 'keep',
  'back_office.pay_rate_rules': 'keep',
  'booking.studio_settings_versions': 'restore',
  'back_office.equipment_types': 'restore',
};

export const migrationEquipmentTypes = [
  { name: 'Reformer', legacyKind: 'reformer' },
  { name: 'Cadillac', legacyKind: 'cadillac' },
  { name: 'Mat', legacyKind: 'mat' },
] as const;

type Db = Pick<
  Prisma.TransactionClient,
  '$queryRawUnsafe' | '$executeRawUnsafe'
>;

export type ResetTable = {
  // schema.table as the logs show it, and quoted for SQL.
  table: string;
  sql: string;
  action: TableAction;
};

export const listResetTables = async (db: Db): Promise<ResetTable[]> => {
  const rows = await db.$queryRawUnsafe<{ table: string; sql: string }[]>(
    `select n.nspname || '.' || c.relname as "table",
            format('%I.%I', n.nspname, c.relname) as "sql"
       from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where c.relkind in ('r', 'p') and not c.relispartition
        and (n.nspname = any($1::text[])
             or (n.nspname = 'pgboss' and c.relname = any($2::text[])))
      order by 1`,
    [...emptiedSchemas],
    pgBossJobTables,
  );
  const tables = rows.map((row) => ({
    ...row,
    action: actions[row.table] ?? ('empty' as const),
  }));
  const missing = Object.keys(actions).filter(
    (name) => !tables.some((t) => t.table === name),
  );
  if (missing.length > 0) {
    throw new Error(`reset_table_missing: ${missing.join(', ')}`);
  }
  return tables;
};

// pg-boss's configuration and Prisma's history, which the reset keeps.
const knownKeptTables = [
  'public._prisma_migrations',
  'pgboss.bam',
  'pgboss.queue',
  'pgboss.schedule',
  'pgboss.subscription',
  'pgboss.version',
];

// Tables the reset neither empties nor knows (in `public`, `pgboss`, or an
// extension's schema); logged so a surprise is seen, never touched.
export const unknownTables = async (db: Db): Promise<string[]> =>
  (
    await db.$queryRawUnsafe<{ table: string }[]>(
      `select n.nspname || '.' || c.relname as "table"
         from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where c.relkind in ('r', 'p') and not c.relispartition
          and n.nspname not in ('pg_catalog', 'information_schema', 'pg_toast')
          and not (n.nspname = any($1::text[]))
          and not (n.nspname = 'pgboss' and c.relname = any($2::text[]))
          and not (n.nspname || '.' || c.relname = any($3::text[]))
        order by 1`,
      [...emptiedSchemas],
      pgBossJobTables,
      knownKeptTables,
    )
  ).map((row) => row.table);

// Tables the connected role could not empty: TRUNCATE needs the privilege,
// and switching a trigger off needs ownership. Checked on the dry run too, so
// Aiven's non-superuser role is proven before the real run.
export const tablesWithoutPrivilege = async (
  db: Db,
  tables: ResetTable[],
): Promise<string[]> =>
  (
    await db.$queryRawUnsafe<{ table: string }[]>(
      `select n.nspname || '.' || c.relname as "table"
         from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where n.nspname || '.' || c.relname = any($1::text[])
          and (not has_schema_privilege(n.oid, 'USAGE')
               or not has_table_privilege(c.oid, 'TRUNCATE')
               or not pg_has_role(current_user, c.relowner, 'USAGE'))
        order by 1`,
      tables.filter((t) => t.action !== 'keep').map((t) => t.table),
    )
  ).map((row) => row.table);

export const rowCount = async (db: Db, sql: string): Promise<number> => {
  const [row] = await db.$queryRawUnsafe<{ count: number }[]>(
    `select count(*)::int as count from ${sql}`,
  );
  return row.count;
};

const keptSettings =
  'select * from booking.studio_settings_versions where version = 1';

// The rows a table holds after the reset.
export const rowsAfter = async (db: Db, table: ResetTable): Promise<number> => {
  if (table.action === 'keep') return rowCount(db, table.sql);
  if (table.table === 'booking.studio_settings_versions') {
    return rowCount(db, `(${keptSettings}) as kept`);
  }
  if (table.table === 'back_office.equipment_types') {
    return migrationEquipmentTypes.length;
  }
  return 0;
};

// The reference rows the reset keeps or restores, for the log.
export const keptReferenceRows = async (db: Db) => ({
  'booking.studio_settings_versions': await db.$queryRawUnsafe<unknown[]>(
    `select id, version, opening_date from (${keptSettings}) as kept`,
  ),
  'back_office.pay_rate_rules': await db.$queryRawUnsafe<unknown[]>(
    `select id, effective_from from back_office.pay_rate_rules
      order by effective_from`,
  ),
  'back_office.equipment_types': migrationEquipmentTypes.map((t) => t.name),
});

type TriggerState = { relation: string; name: string; enabled: string };

// Statement triggers that refuse TRUNCATE (the ledger, payments, evaluations,
// audit records, Studio Settings…). Bit 32 of tgtype is TRUNCATE.
const truncateTriggers = (db: Db, relations: string[]) =>
  db.$queryRawUnsafe<TriggerState[]>(
    `select tgrelid::regclass::text as relation,
            quote_ident(tgname) as name, tgenabled::text as enabled
       from pg_trigger
      where not tgisinternal and tgenabled <> 'D' and (tgtype & 32) <> 0
        and tgrelid = any($1::regclass[])
      order by 1, 2`,
    relations,
  );

const enableClause: Record<string, string> = {
  O: 'ENABLE TRIGGER',
  A: 'ENABLE ALWAYS TRIGGER',
  R: 'ENABLE REPLICA TRIGGER',
};

// One transaction, run by the caller: read Studio Settings version 1,
// switch off only the triggers that refuse TRUNCATE, empty every table in one
// TRUNCATE (no CASCADE: a foreign key from a kept table makes it fail instead
// of emptying that table too), put the reference rows back, and switch the
// same triggers back on as they were. Any error rolls all of it back.
export const resetTables = async (
  db: Db,
  tables: ResetTable[],
): Promise<void> => {
  const truncated = tables.filter((t) => t.action !== 'keep');
  const relations = truncated.map((t) => t.sql);

  await db.$executeRawUnsafe(`set local lock_timeout = '30s'`);
  // Version 1 as JSON, so the copy needs no temporary table (and no TEMP
  // privilege) and comes back column for column.
  const settings = await db.$queryRawUnsafe<{ row: string }[]>(
    `select row_to_json(kept)::text as row from (${keptSettings}) as kept`,
  );
  if (settings.length !== 1) throw new Error('studio_settings_default_missing');

  const triggers = await truncateTriggers(db, relations);
  for (const trigger of triggers) {
    await db.$executeRawUnsafe(
      `alter table ${trigger.relation} disable trigger ${trigger.name}`,
    );
  }

  await db.$executeRawUnsafe(
    `truncate table ${relations.join(', ')} restart identity`,
  );
  await db.$executeRawUnsafe(
    `insert into booking.studio_settings_versions
     select * from json_populate_record(
       null::booking.studio_settings_versions, $1::json)`,
    settings[0].row,
  );
  for (const type of migrationEquipmentTypes) {
    await db.$executeRawUnsafe(
      `insert into back_office.equipment_types
         (id, name, tracking, legacy_kind, updated_at)
       values (gen_random_uuid(), $1, 'unit', $2::back_office."EquipmentKind",
               current_timestamp)`,
      type.name,
      type.legacyKind,
    );
  }

  for (const trigger of triggers) {
    await db.$executeRawUnsafe(
      `alter table ${trigger.relation} ${enableClause[trigger.enabled]} ${trigger.name}`,
    );
  }
  const after = await truncateTriggers(db, relations);
  if (JSON.stringify(after) !== JSON.stringify(triggers)) {
    throw new Error('reset_triggers_not_restored');
  }
};
