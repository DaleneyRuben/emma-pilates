import { createHmac, randomUUID } from 'node:crypto';
import { PgBoss } from 'pg-boss';
import type { PrismaClient } from '../../src/generated/prisma/client';
import { StaffRole } from '../../src/generated/prisma/enums';
import { createPrismaScriptRunStore } from '../../src/script-runner/prisma-script-run-store';
import { runScript } from '../../src/script-runner/run-script';
import { scripts } from '../../src/script-runner/scripts';
import { productionReset } from '../../src/script-runner/scripts/20261217-production-reset';
import { confirmationPhrase } from '../../src/script-runner/scripts/production-reset/reset-guard';
import {
  listResetTables,
  tablesWithoutPrivilege,
} from '../../src/script-runner/scripts/production-reset/reset-tables';
import { bootstrapFirstAdministrator } from '../../src/system-identity/bootstrap/bootstrap-first-administrator';
import { PrismaAdministratorBootstrapUnitOfWork } from '../../src/system-identity/bootstrap/prisma-administrator-bootstrap-unit-of-work';
import { AuthenticationLinkCipher } from '../../src/system-identity/security/authentication-link-cipher';
import { authenticationTokens } from '../../src/system-identity/security/authentication-token-service';
import {
  type PaymentWorld,
  startPaymentWorld,
} from './payment-lifecycle-test-support';
import { type Logged, reviewEmails } from './store-review-seed-test-support';

// The database stamps the Activation Link with its own clock, so a fixed day here
// makes a link that expired before it was issued, seven days later.
const now = new Date();
// The reset itself refuses from February 2027 on, so its own clock stays before.
const resetNow = new Date('2027-01-15T12:00:00.000Z');
const scriptName = '20261217-production-reset';
const kept = new Set([
  'system.script_runs',
  'back_office.pay_rate_rules',
  'booking.studio_settings_versions',
  'back_office.equipment_types',
]);

type Counts = Record<string, number>;

describe('the production reset script (REL-019)', () => {
  let world: PaymentWorld;
  let prisma: PrismaClient;

  const query = async <T extends Record<string, unknown>>(
    text: string,
    values: unknown[] = [],
  ): Promise<T[]> => (await world.pool.query<T>(text, values)).rows;

  // Every table of the four Prisma schemas and pg-boss's job tables, with its
  // row count, read straight from the catalog.
  const counts = async (): Promise<Counts> => {
    const tables = await query<{ name: string }>(
      `select format('%I.%I', n.nspname, c.relname) as name
         from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where c.relkind in ('r', 'p') and not c.relispartition
          and (n.nspname in ('booking', 'back_office', 'studio', 'system')
               or (n.nspname = 'pgboss' and c.relname in ('job', 'job_dependency')))
        order by 1`,
    );
    const result: Counts = {};
    for (const { name } of tables) {
      const [row] = await query<{ count: string }>(
        `select count(*) as count from ${name}`,
      );
      result[name.replaceAll('"', '')] = Number(row.count);
    }
    return result;
  };
  const triggers = () =>
    query<{ name: string; enabled: string }>(
      `select format('%s.%s', tgrelid::regclass, tgname) as name,
              tgenabled as enabled
         from pg_trigger where not tgisinternal order by 1`,
    );
  const reference = async () => ({
    settings: await query(
      `select * from booking.studio_settings_versions order by version`,
    ),
    payRules: await query(
      `select * from back_office.pay_rate_rules order by effective_from`,
    ),
    migrations: await query(
      `select id, migration_name from public._prisma_migrations order by id`,
    ),
  });

  const run = async (
    params: Record<string, unknown>,
    dryRun = false,
    at: Date = resetNow,
  ) => {
    const logged: Logged[] = [];
    await productionReset.run({
      prisma,
      params,
      dryRun,
      now: () => at,
      log: (event, fields = {}) => logged.push({ event, fields }),
    });
    return logged;
  };

  beforeAll(async () => {
    world = await startPaymentWorld();
    prisma = world.prisma;
    // Money moved through the append-only tables (payments, the Credit
    // ledger, referrals, purchase intents, receipts).
    const referrer = await world.newClient('Referente');
    await world.seedAward(referrer.clientId);
    await world.confirmedTransfer('Transferencia');
    // Test data the fixtures do not make: a later Studio Settings version and
    // an Equipment Type by an Administrator, a renamed migration Equipment
    // Type, a queued job, and an earlier script run.
    const [admin] = await query<{ account_id: string }>(
      `select a.id as account_id
         from system.accounts a
         join booking.staff_members s on s.id = a.staff_member_id
        where s.role = 'administrator' and s.deleted_at is null limit 1`,
    );
    await query(
      `insert into booking.studio_settings_versions
         select gen_random_uuid(), 2, cancellation_window_minutes,
                minimum_bookings, minimum_bookings_check_lead_minutes,
                start_date_limit_days, founder_places, founder_discount_percent,
                founder_gap_days, guest_passes_per_client,
                invites_per_host_per_month, invite_reward_classes,
                tax_rate_percent, evaluation_price_centavos,
                nutritionist_fee_centavos,
                renewal_target_months_1_to_6_percent,
                renewal_target_months_7_to_12_percent,
                renewal_target_from_month_13_percent, date '2027-01-05',
                $1, now(), booking_window_days
           from booking.studio_settings_versions where version = 1`,
      [admin.account_id],
    );
    await query(
      `insert into back_office.equipment_types
         (id, name, tracking, created_by_account_id, updated_at)
       values (gen_random_uuid(), 'Pelotas de prueba', 'quantity', $1, now())`,
      [admin.account_id],
    );
    await query(
      `update back_office.equipment_types set name = 'Reformer viejo'
        where legacy_kind = 'reformer'`,
    );
    await query(
      `insert into pgboss.job (name, data)
       values ('system.authentication-email.v1', '{}')`,
    );
    await query(
      `insert into system.script_runs
         (id, script_name, status, params, dry_run, started_at, finished_at, created_at, updated_at)
       values ($1, '20261031-store-review-accounts', 'success', '{}', false, now(), now(), now(), now())`,
      [randomUUID()],
    );
  });

  afterAll(async () => {
    await world?.stop();
  });

  it('is registered and needs the confirmation', () => {
    expect(scripts[scriptName]).toBe(productionReset);
    expect(productionReset.requiredParams).toEqual(['confirmation']);
  });

  it('refuses a wrong confirmation before touching anything', async () => {
    const before = await counts();
    await expect(
      run({ confirmation: 'vaciar produccion emma' }),
    ).rejects.toThrow('confirmation_mismatch');
    await expect(run({ confirmation: 'si' }, true)).rejects.toThrow(
      'confirmation_mismatch',
    );
    expect(await counts()).toEqual(before);
  });

  it('refuses after January 2027', async () => {
    await expect(
      run(
        { confirmation: confirmationPhrase },
        false,
        new Date('2027-02-01T12:00:00.000Z'),
      ),
    ).rejects.toThrow('reset_expired');
  });

  it('writes nothing on a dry run and logs every table', async () => {
    const before = await counts();
    const beforeTriggers = await triggers();
    expect(before['system.accounts']).toBeGreaterThan(0);
    expect(before['booking.credit_ledger_entries']).toBeGreaterThan(0);
    expect(before['booking.payments']).toBeGreaterThan(0);
    expect(before['booking.referrals']).toBeGreaterThan(0);
    expect(before['booking.purchase_intents']).toBeGreaterThan(0);
    expect(before['system.audit_records']).toBeGreaterThan(0);
    expect(before['pgboss.job']).toBeGreaterThan(0);

    const logged = await run({ confirmation: confirmationPhrase }, true);

    expect(await counts()).toEqual(before);
    expect(await triggers()).toEqual(beforeTriggers);
    const lines = logged.filter((l) => l.event === 'production_reset_table');
    expect(lines.map((l) => l.fields.table)).toEqual(
      expect.arrayContaining(Object.keys(before)),
    );
    expect(
      lines.find((l) => l.fields.table === 'system.accounts')?.fields,
    ).toMatchObject({
      action: 'empty',
      rowsNow: before['system.accounts'],
      rowsAfter: 0,
    });
    expect(
      lines.find((l) => l.fields.table === 'booking.studio_settings_versions')
        ?.fields,
    ).toMatchObject({ action: 'restore', rowsNow: 2, rowsAfter: 1 });
    expect(
      lines.find((l) => l.fields.table === 'system.script_runs')?.fields,
    ).toMatchObject({
      action: 'keep',
      rowsAfter: before['system.script_runs'],
    });
    expect(logged.map((l) => l.event)).toEqual(
      expect.arrayContaining([
        'production_reset_kept',
        'production_reset_images',
        'production_reset_dry_run',
      ]),
    );
  });

  it('names a table it does not know, and leaves it alone', async () => {
    await query(`create table public.reset_extra (id int)`);
    try {
      const logged = await run({ confirmation: confirmationPhrase }, true);
      expect(
        logged
          .filter((l) => l.event === 'production_reset_table_skipped')
          .map((l) => l.fields.table),
      ).toEqual(['public.reset_extra']);
    } finally {
      await query(`drop table public.reset_extra`);
    }
  });

  it('finds every table a role that does not own them could not empty', async () => {
    const rollback = new Error('rollback');
    await expect(
      prisma.$transaction(async (tx) => {
        const tables = await listResetTables(tx);
        expect(await tablesWithoutPrivilege(tx, tables)).toEqual([]);
        await tx.$executeRawUnsafe('create role production_reset_probe');
        await tx.$executeRawUnsafe('set local role production_reset_probe');
        const missing = await tablesWithoutPrivilege(tx, tables);
        expect(missing).toHaveLength(
          tables.filter((t) => t.action !== 'keep').length,
        );
        throw rollback;
      }),
    ).rejects.toBe(rollback);
  });

  it('changes nothing when any step fails: a table outside the reset that points at an Account stops the TRUNCATE', async () => {
    const before = await counts();
    const triggersBefore = await triggers();
    await query(
      `create table public.reset_probe (
         account_id uuid references system.accounts (id))`,
    );
    await query(
      `insert into public.reset_probe select id from system.accounts limit 1`,
    );
    try {
      await expect(run({ confirmation: confirmationPhrase })).rejects.toThrow(
        /cannot truncate a table referenced in a foreign key/,
      );
      expect(await counts()).toEqual(before);
      expect(await triggers()).toEqual(triggersBefore);
    } finally {
      await query(`drop table public.reset_probe`);
    }
  });

  it('empties the test data in one run, keeps the migrations, its runs and the reference rows, and leaves every trigger on', async () => {
    const referenceBefore = await reference();
    const triggersBefore = await triggers();
    const runsBefore = await prisma.scriptRun.count();

    const outcome = await runScript({
      command: {
        scriptName,
        params: { confirmation: confirmationPhrase },
        dryRun: false,
        forceRerun: false,
        runUrl: null,
      },
      scripts,
      store: createPrismaScriptRunStore(prisma),
      prisma,
      now: () => resetNow,
      log: () => undefined,
    });

    expect(outcome).toEqual({ outcome: 'success' });
    const after = await counts();
    for (const [table, rows] of Object.entries(after)) {
      if (!kept.has(table)) expect({ table, rows }).toEqual({ table, rows: 0 });
    }
    const referenceAfter = await reference();
    expect(referenceAfter.migrations).toEqual(referenceBefore.migrations);
    expect(referenceAfter.payRules).toEqual(referenceBefore.payRules);
    expect(referenceBefore.settings).toHaveLength(2);
    expect(referenceAfter.settings).toEqual([referenceBefore.settings[0]]);
    expect(
      await query(
        `select name, tracking, legacy_kind, created_by_account_id, archived_at
           from back_office.equipment_types order by legacy_kind`,
      ),
    ).toEqual([
      {
        name: 'Reformer',
        tracking: 'unit',
        legacy_kind: 'reformer',
        created_by_account_id: null,
        archived_at: null,
      },
      {
        name: 'Cadillac',
        tracking: 'unit',
        legacy_kind: 'cadillac',
        created_by_account_id: null,
        archived_at: null,
      },
      {
        name: 'Mat',
        tracking: 'unit',
        legacy_kind: 'mat',
        created_by_account_id: null,
        archived_at: null,
      },
    ]);
    // Its own run row survives and is closed as a success.
    expect(await prisma.scriptRun.count()).toBe(runsBefore + 1);
    expect(
      await prisma.scriptRun.findFirst({
        where: { scriptName },
        select: { status: true },
      }),
    ).toEqual({ status: 'success' });
    expect(await triggers()).toEqual(triggersBefore);
    expect(triggersBefore.every((t) => t.enabled === 'O')).toBe(true);
  });

  it('lets the first-Administrator bootstrap and then the store-review script run', async () => {
    const boss = new PgBoss({
      db: {
        executeSql: async (text, values) => ({
          rows: (await world.pool.query(text, values)).rows,
        }),
      },
      schema: 'pgboss',
      migrate: false,
    });
    const digestEmail = (email: string) =>
      createHmac('sha256', 'test-email-digest-key').update(email).digest();
    const result = await bootstrapFirstAdministrator(
      { email: 'emma@emmapilatesstudio.com', name: 'Emma' },
      {
        unitOfWork: new PrismaAdministratorBootstrapUnitOfWork({
          prisma,
          boss,
          digestEmail,
          now: () => now,
        }),
        tokenIssuer: authenticationTokens,
        linkCipher: new AuthenticationLinkCipher(
          'local-test-key',
          Buffer.alloc(32, 7),
        ),
        now: () => now,
        newId: randomUUID,
      },
    );
    expect(result).toMatchObject({ status: 'created' });
    // She opens her Activation Link.
    const administrator = await prisma.account.findFirstOrThrow({
      where: { staffMember: { role: StaffRole.ADMINISTRATOR } },
      select: { id: true },
    });
    await prisma.account.update({
      where: { id: administrator.id },
      data: { activatedAt: now, emailVerifiedAt: now, pendingExpiresAt: null },
    });

    const outcome = await runScript({
      command: {
        scriptName: '20261031-store-review-accounts',
        params: {},
        dryRun: false,
        forceRerun: true,
        runUrl: null,
      },
      scripts,
      store: createPrismaScriptRunStore(prisma),
      prisma,
      now: () => now,
      log: () => undefined,
    });

    expect(outcome).toEqual({ outcome: 'success' });
    const reviewer = await query<{ store_review: boolean }>(
      `select store_review from system.accounts where email = $1`,
      [reviewEmails.client],
    );
    expect(reviewer).toEqual([{ store_review: true }]);
  });
});
