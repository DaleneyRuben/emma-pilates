import { randomUUID } from 'node:crypto';
import { createPrismaFirstClass } from '../../src/booking/first-class/prisma-first-class';
import { openGuestPass } from '../../src/booking/payments/open-guest-pass';
import {
  day,
  startUnfinishedPurchaseWorld,
} from './unfinished-purchases-test-support';
import { hour, plan } from './payment-lifecycle-test-support';

export { day, hour };

// Sales, passes and purchases go through their own commands; only the class
// itself is written directly, as nobody can book in the past.
export const startFirstClassWorld = async () => {
  const studio = await startUnfinishedPurchaseWorld();
  const { prisma, world } = studio;
  const singleClass = await prisma.plan.create({
    data: {
      name: 'Una clase de prueba',
      durationDays: 30,
      classAllowance: 1,
      priceCentavos: 8_000,
      displayOrder: 90,
    },
  });
  const branch = await prisma.branch.findFirstOrThrow({ select: { id: true } });
  const trainer = await prisma.staffMember.create({
    data: { name: 'Daniela Ortiz', role: 'TRAINER' },
  });
  const classType = await prisma.classType.create({
    data: { name: 'Reformer suave', description: 'Clase', defaultCapacity: 8 },
  });

  type Client = Awaited<ReturnType<typeof world.newClient>>;

  const subscriptionOf = async (clientId: string) =>
    (
      await prisma.subscription.findFirstOrThrow({
        where: { clientId },
        orderBy: { createdAt: 'desc' },
        select: { id: true },
      })
    ).id;

  const book = async (
    person: { clientId: string; accountId: string },
    startsAt: Date,
    outcome?: 'ATTENDED' | 'NO_SHOW',
  ) => {
    const session = await prisma.session.create({
      data: {
        branchId: branch.id,
        classTypeId: classType.id,
        trainerStaffMemberId: trainer.id,
        startsAt,
        endsAt: new Date(startsAt.getTime() + hour),
        capacity: 8,
      },
    });
    const booking = await prisma.booking.create({
      data: {
        sessionId: session.id,
        clientId: person.clientId,
        subscriptionId: await subscriptionOf(person.clientId),
        createdByAccountId: person.accountId,
      },
    });
    if (outcome === undefined) return;
    await prisma.attendanceRecord.create({
      data: {
        bookingId: booking.id,
        outcome,
        recordedByAccountId: studio.administrator.accountId,
        recordedAt: startsAt,
        updatedAt: startsAt,
      },
    });
  };

  return {
    ...studio,
    book,
    /** Somebody who paid for one class. */
    withSingleClass: async (name: string, at: Date = studio.later(0)) => {
      const client = await world.newClient(name);
      await world.commands(at).recordCashPayment(
        {
          clientId: client.clientId,
          planId: singleClass.id,
          branchId: branch.id,
        },
        studio.assistant,
        randomUUID(),
      );
      return client;
    },
    /** Somebody invited by a friend. */
    guestOf: async (host: string, name: string) => {
      const friend = await world.newClient(name);
      const { clientId: hostClientId } = await world.newClient(host);
      await prisma.$transaction((transaction) =>
        openGuestPass(transaction, {
          hostClientId,
          friendClientId: friend.clientId,
          authorAccountId: studio.administrator.accountId,
          now: studio.later(0),
        }),
      );
      return friend;
    },
    /** She starts to buy a Plan in the app and stops halfway. */
    beginFor: async (client: Client, at: Date) =>
      (
        await world
          .commands(at)
          .createPurchaseIntent({ planId: plan.id }, client, randomUUID())
      ).id,
    firstClass: (at: Date) =>
      createPrismaFirstClass(prisma, {
        now: () => at,
        withUnfinishedPurchase: async (principal) =>
          new Set(
            (await studio.purchases(at).list(principal)).items.map(
              (item) => item.clientId,
            ),
          ),
      }),
  };
};

export type FirstClassWorld = Awaited<ReturnType<typeof startFirstClassWorld>>;
