import { monthFacts } from '../../src/back-office/finance/month-facts';
import { createPrismaAdministratorClients } from '../../src/booking/clients/prisma-administrator-clients';
import { notifyPaymentSubmitted } from '../../src/booking/payments/payment-submitted-notice';
import { createPrismaAdministratorPayments } from '../../src/booking/payments/prisma-administrator-payments';
import { createPrismaPromotionContacts } from '../../src/booking/promotion-contacts/prisma-promotion-contacts';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import { recomputeStudioFacts } from '../../src/studio/prisma-studio-facts';
import { readRevenueMonth } from '../../src/studio/prisma-revenue-report';
import { bookingClock } from './booking-command-test-support';
import {
  startStoreReviewWorld,
  type StudioSide,
  type StoreReviewWorld,
} from './store-review-test-support';

const month = new Date('2026-09-01T00:00:00.000Z');
const nextMonth = new Date('2026-10-01T00:00:00.000Z');

describe('store-review activity in reports and Administrator reads (AFT-039)', () => {
  let world: StoreReviewWorld;
  const paymentOf: Record<'real' | 'review', string> = { real: '', review: '' };

  const confirmedSale = async (side: StudioSide) => {
    const subscription = await world.raw.subscription.findUniqueOrThrow({
      where: { id: side.subscriptionId },
      select: { plan: true },
    });
    const { plan } = subscription;
    const payment = await world.raw.payment.create({
      data: {
        clientId: side.clientId,
        planId: plan.id,
        planNameSnapshot: plan.name,
        durationDaysSnapshot: plan.durationDays,
        classAllowanceSnapshot: 8,
        planPriceCentavos: 40_000,
        creditAppliedCentavos: 0,
        amountDueCentavos: 40_000,
        startsOn: month,
        method: 'CASH',
        collectedAtBranchId: side.branchId,
        state: 'CONFIRMED',
        submittedByAccountId: side.accountId,
        submittedAt: bookingClock,
        decidedByAccountId: side.accountId,
        decidedAt: bookingClock,
        subscription: {
          create: {
            clientId: side.clientId,
            planId: plan.id,
            planNameSnapshot: plan.name,
            durationDaysSnapshot: plan.durationDays,
            originalClassAllowance: 8,
            remainingClassAllowance: 8,
            startsOn: nextMonth,
            endsOn: new Date('2026-10-30T00:00:00.000Z'),
            activatedAt: bookingClock,
          },
        },
      },
    });
    return payment.id;
  };

  beforeAll(async () => {
    world = await startStoreReviewWorld();
    paymentOf.real = await confirmedSale(world.real);
    paymentOf.review = await confirmedSale(world.review);
    for (const side of [world.real, world.review]) {
      await world.raw.booking.create({
        data: {
          sessionId: side.sessionId,
          clientId: side.clientId,
          subscriptionId: side.subscriptionId,
          createdByAccountId: side.accountId,
        },
      });
    }
  });

  afterAll(async () => {
    await world?.stop();
  });

  it('counts only the real sale as income, in any scope', async () => {
    for (const scope of ['real', 'all'] as const) {
      const facts = await world.as(scope, () =>
        monthFacts(world.prisma, month, nextMonth),
      );
      expect(facts.cashIncomeCentavos).toBe(40_000);
      const revenue = await world.as(scope, () =>
        readRevenueMonth(world.prisma, { month, today: bookingClock }),
      );
      expect(revenue.cashCentavos).toBe(40_000);
    }
  });

  it('keeps the review Session and Client out of the studio facts', async () => {
    await world.as('all', () =>
      recomputeStudioFacts(world.prisma, { month, now: () => nextMonth }),
    );

    const sessions = await world.raw.sessionFact.findMany({
      select: { sessionId: true },
    });
    expect(sessions.map((fact) => fact.sessionId)).toContain(
      world.real.sessionId,
    );
    expect(sessions.map((fact) => fact.sessionId)).not.toContain(
      world.review.sessionId,
    );
    expect(
      await world.raw.clientMonthFact.count({
        where: { clientId: world.review.clientId },
      }),
    ).toBe(0);
  });

  it('never shows the review sale or Client to the Administrator', async () => {
    const payments = await world.as('real', () =>
      createPrismaAdministratorPayments(world.prisma).list({
        page: 1,
        pageSize: 50,
        status: 'all',
        invoice: 'all',
      } as never),
    );
    const paymentIds = payments.items.map((item) => item.id);
    expect(paymentIds).toContain(paymentOf.real);
    expect(paymentIds).not.toContain(paymentOf.review);

    const clients = await world.as('real', () =>
      createPrismaAdministratorClients(world.prisma).list({
        page: 1,
        pageSize: 50,
        today: bookingClock,
        now: bookingClock,
      }),
    );
    const clientIds = clients.items.map((item) => item.id);
    expect(clientIds).toContain(world.real.clientId);
    expect(clientIds).not.toContain(world.review.clientId);

    const contacts = await world.as('real', () =>
      createPrismaPromotionContacts(world.prisma).listAll(),
    );
    expect(contacts.map((contact) => contact.id)).not.toContain(
      world.review.clientId,
    );
  });

  it('rings no Administrator for a receipt a reviewer sends', async () => {
    const administrator = await world.raw.staffMember.create({
      data: {
        name: 'Paola',
        role: 'ADMINISTRATOR',
        account: {
          create: {
            email: 'paola-store-review@example.com',
            activatedAt: bookingClock,
          },
        },
      },
      select: { account: { select: { id: true } } },
    });

    await world.as('review', () =>
      world.prisma.$transaction((transaction) =>
        notifyPaymentSubmitted(transaction, recordNotification, {
          paymentId: paymentOf.review,
          now: bookingClock,
        }),
      ),
    );
    await world.as('real', () =>
      world.prisma.$transaction((transaction) =>
        notifyPaymentSubmitted(transaction, recordNotification, {
          paymentId: paymentOf.real,
          now: bookingClock,
        }),
      ),
    );

    const notices = await world.raw.notification.findMany({
      where: { accountId: administrator.account!.id },
      select: { destinationId: true },
    });
    expect(notices.map((notice) => notice.destinationId)).toEqual([
      paymentOf.real,
    ]);
  });
});
