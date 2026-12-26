import { randomUUID } from 'node:crypto';
import { openGuestPass } from '../../src/booking/payments/open-guest-pass';
import { createPrismaPaymentCommands } from '../../src/booking/payments/prisma-payment-commands';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import { createPrismaAdapter } from '../../src/database/prisma-adapter';
import { applyDevelopmentFixtures } from '../../src/development-fixtures/apply-development-fixtures';
import { buildDevelopmentFixtures } from '../../src/development-fixtures/development-fixtures';
import { PrismaClient } from '../../src/generated/prisma/client';
import {
  DatabaseTestContext,
  startDatabaseTestContext,
} from './database-test-context';

const today = new Date('2026-09-21T00:00:00.000Z');
const now = new Date('2026-09-21T15:00:00.000Z');

// Idea 17 (owner, 2026-12-23): the host hears that she won a class, never who
// bought a Plan nor which.
describe('the notice of an invitation that won a class (PostgreSQL)', () => {
  let context: DatabaseTestContext;
  let prisma: PrismaClient;

  beforeAll(async () => {
    context = await startDatabaseTestContext();
    prisma = new PrismaClient({
      adapter: createPrismaAdapter(context.databaseUrl),
    });
    await applyDevelopmentFixtures(prisma, {
      fixtures: buildDevelopmentFixtures({ today }),
      passwordHash: 'not-a-real-hash',
    });
  });

  afterAll(async () => {
    await prisma?.$disconnect();
    await context?.stop();
  });

  const planToSell = () =>
    prisma.plan.findFirstOrThrow({ where: { name: 'Paquete de 8 clases' } });

  const newClient = async (name: string, withAccount = true) => {
    const client = await prisma.client.create({
      data: { name, referralCode: `REF-${randomUUID()}` },
    });
    const account = withAccount
      ? await prisma.account.create({
          data: { email: `${randomUUID()}@example.com`, clientId: client.id },
        })
      : null;
    return { clientId: client.id, accountId: account?.id ?? null };
  };

  const givePlan = async (clientId: string, startsOn: string, endsOn: string) =>
    prisma.subscription.create({
      data: {
        clientId,
        planId: (await planToSell()).id,
        planNameSnapshot: 'Paquete de 8 clases',
        durationDaysSnapshot: 30,
        originalClassAllowance: 8,
        remainingClassAllowance: 8,
        startsOn: new Date(startsOn),
        endsOn: new Date(endsOn),
        activatedAt: now,
      },
    });

  const pay = async (clientId: string) => {
    const staff = await prisma.account.findFirstOrThrow({
      where: { email: 'emma.vargas@example.com', deletedAt: null },
      select: { id: true, staffMemberId: true },
    });
    const branch = await prisma.branch.findFirstOrThrow({
      select: { id: true },
    });
    return createPrismaPaymentCommands(prisma, {
      now: () => now,
    }).recordCashPayment(
      { clientId, planId: (await planToSell()).id, branchId: branch.id },
      {
        accountId: staff.id,
        authenticationSessionId: randomUUID(),
        identity: {
          kind: 'staff',
          staffMemberId: staff.staffMemberId!,
          role: 'administrator',
          branchIds: [],
        },
      },
      randomUUID(),
    );
  };

  /** Her friend registers with her code, then buys a first Plan. */
  const friendBuys = async (hostClientId: string) => {
    const friend = await newClient('Amiga Secreta');
    await prisma.$transaction((transaction) =>
      openGuestPass(transaction, {
        hostClientId,
        friendClientId: friend.clientId,
        authorAccountId: friend.accountId!,
        now,
      }),
    );
    await endPlans(friend.clientId);
    await pay(friend.clientId);
    return friend;
  };

  const endPlans = (clientId: string) =>
    prisma.subscription.updateMany({
      where: { clientId, state: 'ACTIVE' },
      data: { state: 'EXPIRED', expiredAt: now },
    });

  const wonBy = (accountId: string | null) =>
    prisma.notification.findMany({
      where: { accountId: accountId!, type: 'guest_pass_reward' },
      select: {
        category: true,
        title: true,
        message: true,
        destinationType: true,
        createdAt: true,
      },
    });

  const inHerPlan = {
    category: 'SUBSCRIPTION_PAYMENT',
    title: '¡Ganaste una clase!',
    message: 'Ya está en tu plan, por invitar a una amiga.',
    destinationType: 'subscription',
    createdAt: now,
  };
  const inTheNextOne = {
    ...inHerPlan,
    message: 'La sumaremos a tu próximo plan, por invitar a una amiga.',
    destinationType: 'plans',
  };

  it('says the class is in her Plan, once', async () => {
    const host = await newClient('Renata');
    await givePlan(host.clientId, '2026-09-10', '2026-10-09');
    const friend = await friendBuys(host.clientId);

    await expect(wonBy(host.accountId)).resolves.toEqual([inHerPlan]);
    await expect(wonBy(friend.accountId)).resolves.toEqual([]);

    await endPlans(friend.clientId);
    await pay(friend.clientId);
    await expect(wonBy(host.accountId)).resolves.toHaveLength(1);
  });

  it('says the next Plan gets it when she has none, and stays quiet when it does', async () => {
    const host = await newClient('Renata');
    await friendBuys(host.clientId);
    await expect(wonBy(host.accountId)).resolves.toEqual([inTheNextOne]);

    await pay(host.clientId);

    await expect(wonBy(host.accountId)).resolves.toEqual([inTheNextOne]);
    await expect(
      prisma.allowanceAdjustment.count({
        where: { clientId: host.clientId, reason: 'INVITE_CONVERTED' },
      }),
    ).resolves.toBe(1);
  });

  it('says it again when the class was undone with the sale and won once more', async () => {
    const host = await newClient('Renata');
    const plan = await givePlan(host.clientId, '2026-09-10', '2026-10-09');
    const friend = await friendBuys(host.clientId);
    const admin = await prisma.account.findFirstOrThrow({
      where: { email: 'emma.vargas@example.com', deletedAt: null },
      select: { id: true },
    });
    const sale = await prisma.payment.findFirstOrThrow({
      // Not the free one of her Guest Pass.
      where: { clientId: friend.clientId, method: { not: 'COURTESY' } },
      select: { id: true },
    });
    await createPrismaVoidPayment(prisma).voidPayment({
      paymentId: sale.id,
      reason: 'Venta registrada por error',
      actor: {
        accountId: admin.id,
        role: 'ADMINISTRATOR',
        impersonationId: null,
      },
      now,
    });
    await prisma.subscription.update({
      where: { id: plan.id },
      data: { state: 'EXPIRED', expiredAt: now },
    });

    await pay(friend.clientId);

    const notices = await wonBy(host.accountId);
    expect(notices).toHaveLength(2);
    expect(notices).toEqual(expect.arrayContaining([inHerPlan, inTheNextOne]));
  });

  it('says once that a class is owed, however often her friend buys', async () => {
    const host = await newClient('Renata');
    const friend = await friendBuys(host.clientId);
    await endPlans(friend.clientId);

    await pay(friend.clientId);

    await expect(wonBy(host.accountId)).resolves.toEqual([inTheNextOne]);
  });

  it('says it is in her Plan when that Plan has not started', async () => {
    const host = await newClient('Renata');
    const plan = await givePlan(host.clientId, '2026-10-01', '2026-10-30');
    await friendBuys(host.clientId);

    await expect(
      prisma.allowanceAdjustment.count({
        where: { subscriptionId: plan.id, reason: 'INVITE_CONVERTED' },
      }),
    ).resolves.toBe(1);
    await expect(wonBy(host.accountId)).resolves.toEqual([inHerPlan]);
  });

  it('tells her when the friend buys before the opening, with no Guest Pass', async () => {
    const host = await newClient('Renata');
    const plan = await givePlan(host.clientId, '2026-10-01', '2026-10-30');
    const friend = await newClient('Amiga');
    await prisma.account.update({
      where: { id: friend.accountId! },
      data: { activatedAt: now },
    });
    await prisma.clientAcquisition.create({
      data: {
        clientId: friend.clientId,
        declaredChannel: 'FRIEND',
        channel: 'FRIEND',
        referralCode: 'RENATA',
        referrerClientId: host.clientId,
      },
    });

    await pay(friend.clientId);

    await expect(
      prisma.allowanceAdjustment.count({
        where: { subscriptionId: plan.id, reason: 'INVITE_CONVERTED' },
      }),
    ).resolves.toBe(1);
    await expect(wonBy(host.accountId)).resolves.toEqual([inHerPlan]);
  });

  it('gives the class to a host without an account and tells nobody', async () => {
    const host = await newClient('Sin cuenta', false);
    await givePlan(host.clientId, '2026-09-10', '2026-10-09');
    const before = await prisma.notification.count({
      where: { type: 'guest_pass_reward' },
    });

    await friendBuys(host.clientId);

    await expect(
      prisma.notification.count({ where: { type: 'guest_pass_reward' } }),
    ).resolves.toBe(before);
    await expect(
      prisma.allowanceAdjustment.count({
        where: { clientId: host.clientId, reason: 'INVITE_CONVERTED' },
      }),
    ).resolves.toBe(1);
  });
});
