import { randomUUID } from 'node:crypto';
import { createPrismaEvaluationCommands } from '../../src/booking/evaluations/prisma-evaluation-commands';
import { listSessionAvailability } from '../../src/booking/session-availability';
import { isolateStoreReview } from '../../src/database/store-review-isolation';
import { runInStoreReviewScope } from '../../src/database/store-review-scope';
import { storeReviewAccounts } from '../../src/script-runner/scripts/store-review-accounts';
import { verifyPassword } from '../../src/system-identity/security/argon2-password-hasher';
import {
  now,
  type PaymentWorld,
  startPaymentWorld,
} from './payment-lifecycle-test-support';
import {
  type Logged,
  reviewEmails as emails,
  bookableReviewSessions,
  reviewSessionsAhead,
} from './store-review-seed-test-support';

const day = 24 * 60 * 60 * 1_000;

describe('the store-review seed script (REL-016, AFT-039)', () => {
  let world: PaymentWorld;

  const run = async (
    params: Record<string, unknown> = {},
    dryRun = false,
    at: Date = now,
  ) => {
    const logged: Logged[] = [];
    await storeReviewAccounts.run({
      prisma: world.prisma,
      params,
      dryRun,
      now: () => at,
      log: (event, fields = {}) => logged.push({ event, fields }),
    });
    return logged;
  };
  const passwordOf = (logged: Logged[], email: string) =>
    logged.find(
      (entry) =>
        entry.event === 'store_review_account_ready' &&
        entry.fields.email === email,
    )?.fields.password as string;
  const accountOf = (email: string) =>
    world.prisma.account.findFirst({
      where: { email, deletedAt: null },
      select: {
        id: true,
        passwordHash: true,
        storeReview: true,
        client: { select: { id: true, name: true } },
        staffMember: {
          select: {
            id: true,
            role: true,
            branchAssignments: {
              where: { deletedAt: null },
              select: { branch: { select: { storeReview: true } } },
            },
          },
        },
      },
    });
  const reviewBranch = () =>
    world.prisma.branch.findFirstOrThrow({
      where: { storeReview: true },
      select: { id: true, name: true, archivedAt: true },
    });

  beforeAll(async () => {
    world = await startPaymentWorld();
  });

  afterAll(async () => {
    await world?.stop();
  });

  it('needs no parameters: the three addresses have defaults', () => {
    expect(storeReviewAccounts.requiredParams ?? []).toEqual([]);
  });

  it('writes nothing on a dry run', async () => {
    const logged = await run({}, true);

    expect(
      await world.prisma.branch.count({ where: { storeReview: true } }),
    ).toBe(0);
    expect(await accountOf(emails.client)).toBeNull();
    expect(logged.map((entry) => entry.event)).toContain(
      'store_review_dry_run',
    );
    expect(JSON.stringify(logged)).not.toContain('password');
  });

  it('makes the hidden Branch, the three marked Accounts and a full agenda', async () => {
    const logged = await run();

    const branch = await reviewBranch();
    expect(branch).toMatchObject({ name: 'Sede Revisión', archivedAt: null });

    const client = await accountOf(emails.client);
    expect(client).toMatchObject({ storeReview: true, staffMember: null });
    const subscription = await world.prisma.subscription.findFirstOrThrow({
      where: { clientId: client!.client!.id },
      select: {
        originalClassAllowance: true,
        payment: { select: { method: true } },
      },
    });
    expect(subscription).toMatchObject({
      originalClassAllowance: 16,
      payment: { method: 'COURTESY' },
    });
    for (const [email, role] of [
      [emails.trainer, 'TRAINER'],
      [emails.nutritionist, 'NUTRITIONIST'],
    ] as const) {
      const staff = await accountOf(email);
      expect(staff).toMatchObject({
        storeReview: true,
        client: null,
        staffMember: {
          role,
          branchAssignments: [{ branch: { storeReview: true } }],
        },
      });
      expect(
        await verifyPassword(staff!.passwordHash!, passwordOf(logged, email)),
      ).toBe(true);
    }
    expect(
      await verifyPassword(
        client!.passwordHash!,
        passwordOf(logged, emails.client),
      ),
    ).toBe(true);

    // Mon–Sat, three classes a day, for the review Trainer only.
    const schedules = await world.prisma.sessionSchedule.findMany({
      where: { branchId: branch.id },
      select: { weekday: true, trainerStaffMemberId: true },
    });
    expect(new Set(schedules.map((row) => row.weekday))).toEqual(
      new Set([1, 2, 3, 4, 5, 6]),
    );
    expect(schedules).toHaveLength(18);
    const trainer = await accountOf(emails.trainer);
    expect(
      schedules.every(
        (row) => row.trainerStaffMemberId === trainer!.staffMember!.id,
      ),
    ).toBe(true);
    const nutritionist = await accountOf(emails.nutritionist);
    expect(
      await world.prisma.availabilityBlock.count({
        where: {
          branchId: branch.id,
          nutritionistStaffMemberId: nutritionist!.staffMember!.id,
        },
      }),
    ).toBe(6);

    // Classes are kept 14 days ahead; every one the Booking Window (7 days)
    // lets a Client book has people and room for the reviewer.
    const sessions = await reviewSessionsAhead(
      world.prisma,
      branch.id,
      now,
      14,
    );
    expect(sessions.length).toBeGreaterThanOrEqual(30);
    const bookable = await bookableReviewSessions(world.prisma, branch.id, now);
    expect(bookable.length).toBeGreaterThanOrEqual(15);
    for (const session of bookable) {
      expect(session.booked).toBeGreaterThanOrEqual(2);
      expect(session.capacity - session.booked).toBeGreaterThanOrEqual(3);
    }
    const fictitious = await world.prisma.account.findMany({
      where: { email: { endsWith: '.invalid' } },
      select: { storeReview: true, passwordHash: true },
    });
    expect(fictitious.length).toBeGreaterThanOrEqual(6);
    expect(
      fictitious.every((row) => row.storeReview && row.passwordHash === null),
    ).toBe(true);
    expect(
      await world.prisma.evaluation.count({
        where: { slot: { branchId: branch.id }, state: 'BOOKED' },
      }),
    ).toBeGreaterThan(0);
  });

  it('shows the agenda to the reviewer and nothing of it to a real Client', async () => {
    const branch = await reviewBranch();
    const isolated = isolateStoreReview(world.prisma);
    const list = (scope: 'real' | 'review') =>
      runInStoreReviewScope(scope, () =>
        listSessionAvailability(isolated)({
          branchId: branch.id,
          from: now,
          until: new Date(now.getTime() + 14 * day),
          limit: 200,
        }),
      );
    expect(await list('real')).toEqual([]);
    expect((await list('review')).length).toBeGreaterThanOrEqual(30);

    const slot = await world.prisma.evaluationSlot.findFirstOrThrow({
      where: {
        branchId: branch.id,
        state: 'PUBLISHED',
        startsAt: { gt: new Date(now.getTime() + day) },
      },
      select: { id: true },
    });
    const luciaAccount = await accountOf('lucia@example.com');
    const evaluations = createPrismaEvaluationCommands(isolated, {
      now: () => now,
    });
    await expect(
      runInStoreReviewScope('real', () =>
        evaluations.bookEvaluation(
          slot.id,
          {
            accountId: luciaAccount!.id,
            authenticationSessionId: randomUUID(),
            identity: { kind: 'client', clientId: luciaAccount!.client!.id },
          },
          randomUUID(),
        ),
      ),
    ).rejects.toMatchObject({ code: 'evaluation_slot_not_found' });
  });

  it('reruns without a second Branch, Account, schedule or fictitious Client', async () => {
    const count = async () => ({
      branches: await world.prisma.branch.count({
        where: { storeReview: true },
      }),
      accounts: await world.prisma.account.count({
        where: { storeReview: true, deletedAt: null },
      }),
      schedules: await world.prisma.sessionSchedule.count(),
      blocks: await world.prisma.availabilityBlock.count(),
      subscriptions: await world.prisma.subscription.count(),
      bookings: await world.prisma.booking.count(),
    });
    const before = await count();
    const passwordBefore = (await accountOf(emails.trainer))!.passwordHash;

    await run();

    expect(await count()).toEqual(before);
    expect((await accountOf(emails.trainer))!.passwordHash).not.toBe(
      passwordBefore,
    );
  });

  it('makes the Account again when a reviewer closed it', async () => {
    const closed = await accountOf(emails.client);
    await world.prisma.account.update({
      where: { id: closed!.id },
      data: { deletedAt: now },
    });

    await run();

    const again = await accountOf(emails.client);
    expect(again).not.toBeNull();
    expect(again!.id).not.toBe(closed!.id);
    expect(again!.storeReview).toBe(true);
  });

  it('never takes over an Account of the wrong kind', async () => {
    await expect(run({ trainerEmail: 'lucia@example.com' })).rejects.toThrow(
      'email_taken',
    );
    await expect(
      run({ clientEmail: 'emma.vargas@example.com' }),
    ).rejects.toThrow('email_taken');
    expect((await accountOf('lucia@example.com'))!.storeReview).toBe(false);
  });

  it('refuses one email for two Accounts and an email that is not one', async () => {
    await expect(
      run({ clientEmail: emails.trainer.toUpperCase() }),
    ).rejects.toThrow('emails_equal');
    await expect(run({ clientEmail: 'not-an-email' })).rejects.toThrow(
      'email_invalid',
    );
  });
});
