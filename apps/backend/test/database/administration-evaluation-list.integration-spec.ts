import { createPrismaOversight } from '../../src/booking/administration/prisma-oversight';
import { createPrismaEvaluationCommands } from '../../src/booking/evaluations/prisma-evaluation-commands';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import {
  branchIdOf,
  fixtureNow,
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

// WEB-008 (AW25): the Administrator's Evaluation list is scoped to the
// Branch the Evaluation happens at, and says whether each is the Client's
// first or a follow-up (NUT-001 D12), never storing it.
describe('Prisma administration Evaluation list for AW25', () => {
  let world: EvaluationTestWorld;
  const oversight = () =>
    createPrismaOversight(world.prisma, { now: () => fixtureNow });
  const administrator = () => world.principalOf('paola.mendoza@example.com');
  const range = {
    from: new Date('2026-09-21T04:00:00.000Z'),
    until: new Date('2026-10-22T04:00:00.000Z'),
    page: 1,
    pageSize: 20,
  };

  const book = async (
    clientKey: 'ana' | 'bea',
    month: '09' | '10',
    included: boolean,
  ) => {
    const client = await world.prisma.client.findUniqueOrThrow({
      where: { id: deterministicId(`test-client:${clientKey}`) },
      select: {
        id: true,
        subscriptions: { select: { id: true, planId: true } },
        account: { select: { id: true } },
      },
    });
    const slot = await world.prisma.evaluationSlot.findFirstOrThrow({
      where: {
        state: 'PUBLISHED',
        startsAt: {
          gt: fixtureNow,
          gte: new Date(`2026-${month}-01T04:00:00.000Z`),
        },
        evaluations: { none: {} },
      },
      orderBy: { startsAt: 'asc' },
    });
    // One included Evaluation per Subscription. A later one is its own
    // Payment and names no Subscription.
    const payment = included
      ? null
      : await world.prisma.payment.create({
          data: {
            clientId: client.id,
            planId: client.subscriptions[0].planId,
            kind: 'EVALUATION',
            method: 'TRANSFER',
            state: 'CONFIRMED',
            planNameSnapshot: 'Evaluación',
            durationMonthsSnapshot: 3,
            durationDaysSnapshot: 90,
            classAllowanceSnapshot: 1,
            planPriceCentavos: 7_000,
            creditAppliedCentavos: 0,
            amountDueCentavos: 7_000,
            startsOn: new Date(`2026-${month}-01T00:00:00.000Z`),
            submittedByAccountId: client.account!.id,
            submittedAt: fixtureNow,
            decidedByAccountId: client.account!.id,
            decidedAt: fixtureNow,
          },
          select: { id: true },
        });
    await world.prisma.evaluation.create({
      data: {
        clientId: client.id,
        evaluationSlotId: slot.id,
        eligibilityMonth: new Date(`2026-${month}-01T00:00:00.000Z`),
        subscriptionId: included ? client.subscriptions[0].id : null,
        paymentId: payment?.id ?? null,
        nutritionistCostCentavos: 5_000,
        createdByAccountId: client.account!.id,
      },
    });
  };

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
    await book('ana', '09', true);
    await book('ana', '10', false);
    await book('bea', '09', true);
  });

  afterAll(async () => {
    await world?.stop();
  });

  it('keeps only the Evaluations held at the chosen Branch', async () => {
    const centro = await oversight().listEvaluations(
      { ...range, branchId: branchIdOf('centro') },
      await administrator(),
    );
    const equipetrol = await oversight().listEvaluations(
      { ...range, branchId: branchIdOf('equipetrol') },
      await administrator(),
    );

    expect(centro.totalItems).toBe(3);
    expect(
      centro.items.every((item) => item.branchId === branchIdOf('centro')),
    ).toBe(true);
    expect(equipetrol).toMatchObject({ totalItems: 0, items: [] });
  });

  it("derives each Evaluation's kind from the Client's earlier ones", async () => {
    const page = await oversight().listEvaluations(
      { ...range, branchId: branchIdOf('centro') },
      await administrator(),
    );

    expect(page.items.map((item) => [item.clientName, item.kind])).toEqual([
      ['Ana Justiniano', 'first'],
      ['Bea Montaño', 'first'],
      ['Ana Justiniano', 'follow_up'],
    ]);
    // Staff usability 2.1: «Pagada» or «Incluida», never the payment state.
    expect(
      page.items.every((item) => ['paid', 'included'].includes(item.coverage)),
    ).toBe(true);
  });

  it('lists one Client’s Evaluations newest first whatever the date', async () => {
    const page = await oversight().listEvaluations(
      { clientId: deterministicId('test-client:ana'), page: 1, pageSize: 20 },
      await administrator(),
    );

    expect(page.items.map((item) => [item.clientName, item.kind])).toEqual([
      ['Ana Justiniano', 'follow_up'],
      ['Ana Justiniano', 'first'],
    ]);
    expect(page.totalItems).toBe(2);
  });

  // Audit V07-12: a missed Evaluation used to leave her file and her app.
  it('keeps a missed one in her file and her history, not in the agenda', async () => {
    const ana = deterministicId('test-client:ana');
    const missed = await world.prisma.evaluation.findFirstOrThrow({
      where: { clientId: ana },
      orderBy: { slot: { startsAt: 'asc' } },
      select: { id: true, slot: { select: { startsAt: true } } },
    });
    const later = new Date(missed.slot.startsAt.getTime() + 60_000);
    const commands = createPrismaEvaluationCommands(world.prisma, {
      now: () => later,
    });
    const client = await world.principalOf(
      (
        await world.prisma.account.findFirstOrThrow({
          where: { clientId: ana },
        })
      ).email,
    );
    await commands.recordEvaluationNoShow(missed.id, await administrator());

    const file = await oversight().listEvaluations(
      { clientId: ana, page: 1, pageSize: 20 },
      await administrator(),
    );
    expect(file.items.map((item) => item.missed)).toEqual([false, true]);
    const agenda = await oversight().listEvaluations(
      range,
      await administrator(),
    );
    expect(agenda.items.map((item) => item.evaluationId)).not.toContain(
      missed.id,
    );
    const past = await commands.listClientEvaluations(
      { scope: 'past' },
      client,
    );
    expect(past.items).toEqual([
      expect.objectContaining({ id: missed.id, state: 'no_show' }),
    ]);
    const upcoming = await commands.listClientEvaluations(
      { scope: 'upcoming' },
      client,
    );
    expect(upcoming.items.map(({ id }) => id)).not.toContain(missed.id);
  });
});
