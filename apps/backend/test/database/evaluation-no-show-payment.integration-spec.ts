import { randomUUID } from 'node:crypto';
import { createPrismaEvaluationCommands } from '../../src/booking/evaluations/prisma-evaluation-commands';
import { createPrismaPaymentCommands } from '../../src/booking/payments/prisma-payment-commands';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import {
  createCarlaBlocks,
  slotIdAt,
} from './evaluation-bookings-test-support';
import {
  EvaluationTestWorld,
  fixtureNow,
  startEvaluationTestWorld,
} from './evaluation-test-support';

describe('no show evaluation payment', () => {
  let world: EvaluationTestWorld;
  let mondayBlockId: string;

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
    ({ mondayBlockId } = await createCarlaBlocks(
      world,
      createPrismaEvaluationCommands(world.prisma, { now: () => fixtureNow }),
    ));
  });

  afterAll(async () => {
    await world?.stop();
  });

  it('confirms a transfer after the Evaluation is marked no show', async () => {
    await world.prisma.client.create({
      data: {
        name: 'Noemi Paz',
        referralCode: `REF-${randomUUID().slice(0, 8)}`,
        account: {
          create: {
            email: 'noemi@example.com',
            activatedAt: fixtureNow,
            emailVerifiedAt: fixtureNow,
          },
        },
        subscriptions: {
          create: {
            planId: deterministicId('plan:paquete-8'),
            planNameSnapshot: 'Paquete de 8 clases',
            durationDaysSnapshot: 30,
            originalClassAllowance: 8,
            remainingClassAllowance: 8,
            startsOn: new Date('2026-09-01T00:00:00.000Z'),
            endsOn: new Date('2026-11-30T00:00:00.000Z'),
            activatedAt: fixtureNow,
          },
        },
      },
    });
    const client = await world.principalOf('noemi@example.com');
    const slotId = await slotIdAt(
      world.prisma,
      mondayBlockId,
      '2026-10-12T16:00:00.000Z',
    );
    const booked = await createPrismaEvaluationCommands(world.prisma, {
      now: () => fixtureNow,
    }).bookPaidEvaluation(slotId, client, randomUUID());
    if (booked.paymentId === null) {
      throw new Error('A paid Evaluation books with its own Payment');
    }
    // V07-08: she missed it while her receipt was still in review.
    const commands = createPrismaEvaluationCommands(world.prisma, {
      now: () => new Date('2026-10-12T17:00:00.000Z'),
    });
    const nutritionist = await world.principalOf('carla@example.com');
    await commands.recordEvaluationNoShow(booked.id, nutritionist);
    await commands.recordEvaluationAttended(booked.id, nutritionist);
    await commands.recordEvaluationNoShow(booked.id, nutritionist);

    await createPrismaPaymentCommands(world.prisma, {
      now: () => fixtureNow,
    }).confirmTransfer(
      { paymentId: booked.paymentId },
      await world.principalOf('paola.mendoza@example.com'),
    );

    await expect(
      world.prisma.payment.findUniqueOrThrow({
        where: { id: booked.paymentId },
        select: {
          state: true,
          evaluation: {
            select: { state: true, nutritionistCostCentavos: true },
          },
        },
      }),
    ).resolves.toEqual({
      state: 'CONFIRMED',
      evaluation: { state: 'NO_SHOW', nutritionistCostCentavos: 5_000 },
    });
  });

  it('rejects the payment of an expired no show and keeps the outcome', async () => {
    await world.prisma.client.create({
      data: {
        name: 'Nora Paz',
        referralCode: `REF-${randomUUID().slice(0, 8)}`,
        account: {
          create: {
            email: 'nora@example.com',
            activatedAt: fixtureNow,
            emailVerifiedAt: fixtureNow,
          },
        },
        subscriptions: {
          create: {
            planId: deterministicId('plan:paquete-8'),
            planNameSnapshot: 'Paquete de 8 clases',
            durationDaysSnapshot: 30,
            originalClassAllowance: 8,
            remainingClassAllowance: 8,
            startsOn: new Date('2026-09-01T00:00:00.000Z'),
            endsOn: new Date('2026-11-30T00:00:00.000Z'),
            activatedAt: fixtureNow,
          },
        },
      },
    });
    const client = await world.principalOf('nora@example.com');
    const slotId = await slotIdAt(
      world.prisma,
      mondayBlockId,
      '2026-10-12T13:45:00.000Z',
    );
    const booked = await createPrismaEvaluationCommands(world.prisma, {
      now: () => fixtureNow,
    }).bookPaidEvaluation(slotId, client, randomUUID());
    await world.prisma.evaluation.update({
      where: { id: booked.id },
      data: { state: 'NO_SHOW', nutritionistCostCentavos: 5_000 },
    });
    const later = createPrismaEvaluationCommands(world.prisma, {
      now: () => new Date(fixtureNow.getTime() + 24 * 60 * 60 * 1_000),
    });

    await expect(later.releaseExpiredEvaluationHolds()).resolves.toBe(0);
    await expect(
      world.prisma.evaluation.findUniqueOrThrow({
        where: { id: booked.id },
        select: {
          state: true,
          cancellationCause: true,
          payment: { select: { state: true } },
        },
      }),
    ).resolves.toEqual({
      state: 'NO_SHOW',
      cancellationCause: null,
      payment: { state: 'PENDING' },
    });
  });

  it('leaves a past booked evaluation pending when the hold expires', async () => {
    await world.prisma.client.create({
      data: {
        name: 'Nadia Paz',
        referralCode: `REF-${randomUUID().slice(0, 8)}`,
        account: {
          create: {
            email: 'nadia@example.com',
            activatedAt: fixtureNow,
            emailVerifiedAt: fixtureNow,
          },
        },
        subscriptions: {
          create: {
            planId: deterministicId('plan:paquete-8'),
            planNameSnapshot: 'Paquete de 8 clases',
            durationDaysSnapshot: 30,
            originalClassAllowance: 8,
            remainingClassAllowance: 8,
            startsOn: new Date('2026-09-01T00:00:00.000Z'),
            endsOn: new Date('2026-11-30T00:00:00.000Z'),
            activatedAt: fixtureNow,
          },
        },
      },
    });
    const client = await world.principalOf('nadia@example.com');
    const startsAt = '2026-10-12T14:30:00.000Z';
    const slotId = await slotIdAt(world.prisma, mondayBlockId, startsAt);
    const booked = await createPrismaEvaluationCommands(world.prisma, {
      now: () => fixtureNow,
    }).bookPaidEvaluation(slotId, client, randomUUID());
    const afterSlot = createPrismaEvaluationCommands(world.prisma, {
      now: () => new Date(new Date(startsAt).getTime() + 25 * 60 * 60 * 1_000),
    });

    await expect(afterSlot.releaseExpiredEvaluationHolds()).resolves.toBe(0);
    await expect(
      world.prisma.evaluation.findUniqueOrThrow({
        where: { id: booked.id },
        select: { state: true, payment: { select: { state: true } } },
      }),
    ).resolves.toEqual({
      state: 'BOOKED',
      payment: { state: 'PENDING' },
    });
  });
});
