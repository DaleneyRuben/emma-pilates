import { randomUUID } from 'node:crypto';
import { createPrismaAdministratorClients } from '../../src/booking/clients/prisma-administrator-clients';
import { PaymentKind, PaymentState } from '../../src/generated/prisma/client';
import { day, startHealthPauseWorld, today } from './health-pause-test-support';

// Audit finding 3-A3-04: her row names the plan that ended, and says so when
// all she bought is an Evaluation.
describe('What a Client without a plan had, on the directory (PostgreSQL)', () => {
  let world: Awaited<ReturnType<typeof startHealthPauseWorld>>;

  beforeAll(async () => {
    world = await startHealthPauseWorld();
  });
  afterAll(() => world?.stop());

  const rowOf = async (name: string) => {
    const { items } = await createPrismaAdministratorClients(world.prisma).list(
      {
        page: 1,
        pageSize: 20,
        query: name,
        today: day('2026-09-21'),
        now: today,
      },
    );
    expect(items).toHaveLength(1);
    return items[0];
  };

  const buyEvaluation = async (clientId: string, state: PaymentState) => {
    const plan = await world.prisma.plan.findFirstOrThrow();
    await world.prisma.payment.create({
      data: {
        clientId,
        planId: plan.id,
        planNameSnapshot: plan.name,
        durationDaysSnapshot: 30,
        classAllowanceSnapshot: 1,
        planPriceCentavos: 15_000,
        creditAppliedCentavos: 0,
        amountDueCentavos: 15_000,
        startsOn: day('2026-09-01'),
        method: 'TRANSFER',
        kind: PaymentKind.EVALUATION,
        state,
        submittedByAccountId: world.administrator.accountId,
        submittedAt: today,
        ...(state === PaymentState.PENDING
          ? {}
          : {
              decidedByAccountId: world.administrator.accountId,
              decidedAt: today,
            }),
        ...(state === PaymentState.VOIDED
          ? {
              voidedByAccountId: world.administrator.accountId,
              voidedAt: today,
              voidReason: 'Se cobró dos veces',
            }
          : {}),
      },
    });
  };

  it('names no plan whose sale was voided', async () => {
    const client = await world.newClient('Anulada Inés');
    await world.sell(client.clientId, '2026-08-01', '2026-08-30');
    const voided = await world.sell(
      client.clientId,
      '2026-09-10',
      '2026-10-09',
    );
    await world.prisma.subscription.update({
      where: { id: voided.id },
      data: {
        endsOn: day('2026-09-15'),
        endedByVoid: true,
        planNameSnapshot: 'El anulado',
      },
    });
    const row = await rowOf('Anulada Inés');
    expect(row.lastPlanName).toEqual(expect.any(String));
    expect(row.lastPlanName).not.toBe('El anulado');
    expect(row.planEndsOn).toEqual(day('2026-08-30'));

    await world.prisma.subscription.updateMany({
      where: { clientId: client.clientId },
      data: { endedByVoid: true },
    });
    await expect(rowOf('Anulada Inés')).resolves.toMatchObject({
      lastPlanName: null,
    });
  });

  it('names the last plan that ended, and only when it ended', async () => {
    const ended = await world.newClient('Vencida Rocío');
    const first = await world.sell(ended.clientId, '2026-07-01', '2026-07-30');
    await world.sell(ended.clientId, '2026-08-01', '2026-08-30');
    await world.prisma.subscription.update({
      where: { id: first.id },
      data: { planNameSnapshot: 'Un plan de antes' },
    });
    const current = await world.newClient('Vigente Carla');
    await world.sell(current.clientId, '2026-07-01', '2026-07-30');
    await world.sell(current.clientId, '2026-09-01', '2026-09-30');
    await world.newClient('Nueva Paola');

    const row = await rowOf('Vencida Rocío');
    expect(row).toMatchObject({
      planName: null,
      subscriptionStatus: 'expired',
      planEndsOn: day('2026-08-30'),
    });
    expect(row.lastPlanName).toEqual(expect.any(String));
    expect(row.lastPlanName).not.toBe('Un plan de antes');
    await expect(rowOf('Vigente Carla')).resolves.toMatchObject({
      lastPlanName: null,
      planEndsOn: day('2026-09-30'),
    });
    await expect(rowOf('Nueva Paola')).resolves.toMatchObject({
      lastPlanName: null,
      planEndsOn: null,
      hasPaidEvaluation: false,
    });
  });

  it.each([
    ['CONFIRMED', true],
    ['PENDING', false],
    ['VOIDED', false],
  ] as const)('tells an Evaluation sale %s: %s', async (state, bought) => {
    const name = `Evaluación ${randomUUID().slice(0, 8)}`;
    const { clientId } = await world.newClient(name);
    await buyEvaluation(clientId, state);
    await expect(rowOf(name)).resolves.toMatchObject({
      hasPaidEvaluation: bought,
    });
  });
});
