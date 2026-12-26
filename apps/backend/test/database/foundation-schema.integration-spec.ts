import { randomUUID } from 'node:crypto';
import { DatabaseError, PoolClient } from 'pg';
import {
  DatabaseTestContext,
  startDatabaseTestContext,
} from './database-test-context';

describe('foundation migration', () => {
  let context: DatabaseTestContext;

  beforeAll(async () => {
    context = await startDatabaseTestContext();
  });

  afterAll(async () => {
    await context?.stop();
  });

  it('installs only approved business tables in their owning schemas', async () => {
    const result = await context.pool.query<{ table_name: string }>(`
      SELECT table_schema || '.' || table_name AS table_name
      FROM information_schema.tables
      WHERE table_schema IN ('back_office', 'booking', 'studio', 'system')
        AND table_type = 'BASE TABLE'
      ORDER BY table_schema, table_name
    `);

    expect(result.rows.map(({ table_name: tableName }) => tableName)).toEqual([
      'back_office.attendance_reviews',
      'back_office.cash_close_explanations',
      'back_office.cash_closes',
      'back_office.cost_budget_lines',
      'back_office.equipment',
      'back_office.equipment_issues',
      'back_office.equipment_stocks',
      'back_office.equipment_types',
      'back_office.expense_categories',
      'back_office.expenses',
      'back_office.pay_rate_rules',
      'back_office.pay_statement_lines',
      'back_office.pay_statements',
      'back_office.recurring_expenses',
      'back_office.salary_payments',
      'back_office.staff_pay_periods',
      'back_office.staff_payout_qrs',
      'back_office.staff_salaries',
      'back_office.supplies',
      'back_office.supply_restocks',
      'back_office.withdrawals',
      'booking.allowance_adjustments',
      'booking.attendance_records',
      'booking.availability_blocks',
      'booking.booking_arrivals',
      'booking.bookings',
      'booking.branch_whatsapp_numbers',
      'booking.branches',
      'booking.class_types',
      'booking.client_acquisitions',
      'booking.client_contacts',
      'booking.client_promotions_consents',
      'booking.clients',
      'booking.contact_alerts',
      'booking.credit_ledger_entries',
      'booking.credit_reservations',
      'booking.evaluation_slots',
      'booking.evaluations',
      'booking.founder_memberships',
      'booking.freeze_moves',
      'booking.freezes',
      'booking.guest_passes',
      'booking.health_pause_changes',
      'booking.health_pause_freeze_effects',
      'booking.health_pause_returned_classes',
      'booking.health_pause_sale_moves',
      'booking.health_pauses',
      'booking.lifecycle_messages',
      'booking.nutritionist_days_off',
      'booking.owed_campaign_classes',
      'booking.payment_invoices',
      'booking.payment_mistake_reports',
      'booking.payment_observations',
      'booking.payment_regularizations',
      'booking.payments',
      'booking.plans',
      'booking.presale_interests',
      'booking.promotion_contacts',
      'booking.promotions',
      'booking.purchase_intents',
      'booking.referral_codes',
      'booking.referrals',
      'booking.session_schedules',
      'booking.sessions',
      'booking.staff_branch_assignments',
      'booking.staff_members',
      'booking.studio_closure_moves',
      'booking.studio_closures',
      'booking.studio_settings_versions',
      'booking.subscriptions',
      'booking.waitlist_entries',
      'studio.cancelled_session_facts',
      'studio.client_month_facts',
      'studio.recommendations',
      'studio.session_facts',
      'system.account_devices',
      'system.account_email_changes',
      'system.accounts',
      'system.audit_records',
      'system.authentication_sessions',
      'system.authentication_throttle_events',
      'system.authentication_tokens',
      'system.biometric_keys',
      'system.email_suppressions',
      'system.feedback',
      'system.idempotency_records',
      'system.image_assets',
      'system.image_variants',
      'system.impersonation_sessions',
      'system.notification_deliveries',
      'system.notifications',
      'system.script_runs',
    ]);
  });

  it('requires every account to belong to exactly one domain identity', async () => {
    await expectDatabaseError(
      context,
      async (client) => {
        await client.query(
          `
            INSERT INTO system.accounts (id, email, updated_at)
            VALUES ($1, $2, CURRENT_TIMESTAMP)
          `,
          [randomUUID(), 'identity@example.com'],
        );
      },
      '23514',
      'accounts_exactly_one_domain_identity_check',
    );
  });

  it('allows only one current authentication token per account and purpose', async () => {
    const clientId = randomUUID();
    const accountId = randomUUID();

    await expectDatabaseError(
      context,
      async (client) => {
        await client.query(
          `
            INSERT INTO booking.clients (id, name, referral_code, updated_at)
            VALUES ($1, 'Test Client', $2, CURRENT_TIMESTAMP)
          `,
          [clientId, `ref-${clientId}`],
        );
        await client.query(
          `
            INSERT INTO system.accounts (id, email, client_id, updated_at)
            VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
          `,
          [accountId, `${accountId}@example.com`, clientId],
        );
        await client.query(
          `
            INSERT INTO system.authentication_tokens
              (id, account_id, purpose, token_digest, expires_at)
            VALUES
              ($1, $2, 'verification', $3, CURRENT_TIMESTAMP + INTERVAL '1 hour'),
              ($4, $2, 'verification', $5, CURRENT_TIMESTAMP + INTERVAL '1 hour')
          `,
          [
            randomUUID(),
            accountId,
            Buffer.from('first'),
            randomUUID(),
            Buffer.from('second'),
          ],
        );
      },
      '23505',
      'authentication_tokens_one_current_per_account_purpose_key',
    );
  });

  it('stores a hashed registration continuation in authentication tokens', async () => {
    const client = await context.pool.connect();
    const clientId = randomUUID();
    const accountId = randomUUID();

    try {
      await client.query('BEGIN');
      await client.query(
        `
          INSERT INTO booking.clients (id, name, referral_code, updated_at)
          VALUES ($1, 'Test Client', $2, CURRENT_TIMESTAMP)
        `,
        [clientId, `ref-${clientId}`],
      );
      await client.query(
        `
          INSERT INTO system.accounts (id, email, client_id, updated_at)
          VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
        `,
        [accountId, `${accountId}@example.com`, clientId],
      );

      const result = await client.query<{ purpose: string }>(
        `
          INSERT INTO system.authentication_tokens
            (id, account_id, purpose, token_digest, expires_at)
          VALUES
            ($1, $2, 'registration_continuation', $3, CURRENT_TIMESTAMP + INTERVAL '7 days')
          RETURNING purpose::text
        `,
        [randomUUID(), accountId, Buffer.from('continuation-digest')],
      );

      expect(result.rows).toEqual([{ purpose: 'registration_continuation' }]);
    } finally {
      await client.query('ROLLBACK');
      client.release();
    }
  });

  it('treats active branch names as unique after trimming and case folding', async () => {
    await expectDatabaseError(
      context,
      async (client) => {
        await client.query(
          `
            INSERT INTO booking.branches (id, name, address, updated_at)
            VALUES
              ($1, 'Central', 'First address', CURRENT_TIMESTAMP),
              ($2, ' central ', 'Second address', CURRENT_TIMESTAMP)
          `,
          [randomUUID(), randomUUID()],
        );
      },
      '23505',
      'branches_active_normalized_name_key',
    );
  });

  it('keeps audit records append-only', async () => {
    const auditRecordId = randomUUID();

    await expectDatabaseError(
      context,
      async (client) => {
        await client.query(
          `
            INSERT INTO system.audit_records
              (id, action_code, outcome, actor_kind, target_type, correlation_id)
            VALUES ($1, 'test.created', 'succeeded', 'system', 'test', $2)
          `,
          [auditRecordId, randomUUID()],
        );
        await client.query(
          'UPDATE system.audit_records SET action_code = $1 WHERE id = $2',
          ['test.changed', auditRecordId],
        );
      },
      '55000',
    );
  });
});

const expectDatabaseError = async (
  context: DatabaseTestContext,
  action: (client: PoolClient) => Promise<void>,
  code: string,
  constraint?: string,
): Promise<void> => {
  const client = await context.pool.connect();

  try {
    await client.query('BEGIN');

    try {
      await action(client);
      throw new Error('Expected the database operation to fail');
    } catch (error) {
      expect(error).toBeInstanceOf(DatabaseError);
      expect(error).toMatchObject({
        code,
        ...(constraint ? { constraint } : {}),
      });
    }
  } finally {
    await client.query('ROLLBACK');
    client.release();
  }
};
