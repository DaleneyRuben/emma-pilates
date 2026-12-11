import { AdministrationError } from '../../src/booking/administration/administration-errors';
import { createPrismaOversight } from '../../src/booking/administration/prisma-oversight';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import {
  fixtureNow,
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';
import { attachClientPhoto } from './client-photo-test-support';

const codeOf = async (work: Promise<unknown>): Promise<string> => {
  try {
    await work;
    return 'resolved';
  } catch (error) {
    if (error instanceof AdministrationError) return error.code;
    return String(error);
  }
};

describe('Prisma administration oversight reads', () => {
  let world: EvaluationTestWorld;
  const oversight = () =>
    createPrismaOversight(world.prisma, { now: () => fixtureNow });
  const administrator = () => world.principalOf('paola.mendoza@example.com');
  let anaPhoto: string;

  beforeAll(async () => {
    world = await startEvaluationTestWorld();

    const ana = await world.prisma.client.findUniqueOrThrow({
      where: { id: deterministicId('test-client:ana') },
      select: {
        id: true,
        subscriptions: { select: { id: true } },
        account: { select: { id: true } },
      },
    });
    const slot = await world.prisma.evaluationSlot.findFirstOrThrow({
      where: { state: 'PUBLISHED', startsAt: { gt: fixtureNow } },
      orderBy: { startsAt: 'asc' },
    });
    await world.prisma.evaluation.create({
      data: {
        clientId: ana.id,
        evaluationSlotId: slot.id,
        eligibilityMonth: new Date('2026-09-01T00:00:00.000Z'),
        subscriptionId: ana.subscriptions[0].id,
        createdByAccountId: ana.account!.id,
      },
    });
    anaPhoto = await attachClientPhoto(world.prisma, ana.id);
    await world.prisma.client.update({
      where: { id: ana.id },
      data: { phone: '+59170000001' },
    });
    await world.prisma.founderMembership.create({
      data: { clientId: ana.id, number: 1, since: fixtureNow },
    });
  });

  afterAll(async () => {
    await world?.stop();
  });

  it('lists booked Evaluations in a date range, with the Client photo, for Administrators only', async () => {
    const page = await oversight().listEvaluations(
      {
        from: new Date('2026-09-21T04:00:00.000Z'),
        until: new Date('2026-10-21T04:00:00.000Z'),
        page: 1,
        pageSize: 20,
      },
      await administrator(),
    );

    expect(page.totalItems).toBe(1);
    expect(page.items[0]).toMatchObject({
      clientName: 'Ana Justiniano',
      clientPhoto: { imageAssetId: anaPhoto },
      nutritionistName: expect.any(String) as string,
      branchName: expect.any(String) as string,
    });
    // BG-9: the detail shows her phone and the Plan she has today.
    const ana = await world.prisma.client.findUniqueOrThrow({
      where: { id: deterministicId('test-client:ana') },
      select: {
        id: true,
        subscriptions: {
          where: {
            state: 'ACTIVE',
            startsOn: { lte: fixtureNow },
            endsOn: { gte: new Date('2026-09-21T00:00:00.000Z') },
          },
          select: { planNameSnapshot: true, endsOn: true },
        },
      },
    });
    expect(ana.subscriptions).toHaveLength(1);
    expect(page.items[0]).toMatchObject({
      clientId: ana.id,
      clientPhone: '+59170000001',
      planName: ana.subscriptions[0].planNameSnapshot,
      planEndsOn: ana.subscriptions[0].endsOn.toISOString().slice(0, 10),
    });
    await expect(
      codeOf(
        oversight().listEvaluations(
          { from: fixtureNow, until: fixtureNow, page: 1, pageSize: 20 },
          await world.principalOf('camila.rojas@example.com'),
        ),
      ),
    ).resolves.toBe('administration_access_denied');
  });

  it('lists the Fundadoras with each Client photo', async () => {
    await expect(
      oversight().listFounders(await administrator()),
    ).resolves.toMatchObject({
      items: [
        {
          number: 1,
          clientName: 'Ana Justiniano',
          clientPhoto: { imageAssetId: anaPhoto },
        },
      ],
    });
  });

  it('lists Referrals searchable by either Client without accents', async () => {
    const all = await oversight().listReferrals(
      { page: 1, pageSize: 20 },
      await administrator(),
    );
    expect(all.totalItems).toBe(2);
    expect(all.items[0]).toEqual(
      expect.objectContaining({
        referrerName: expect.any(String) as string,
        referredName: expect.any(String) as string,
        state: expect.stringMatching(/pending|awarded/) as string,
      }),
    );
    const sofia = await oversight().listReferrals(
      { query: 'sofia', page: 1, pageSize: 20 },
      await administrator(),
    );
    expect(sofia.totalItems).toBe(2);
  });

  it('sums confirmed income by month and method, attributing only cash to a Branch', async () => {
    const range = {
      from: new Date('2026-08-01T04:00:00.000Z'),
      until: new Date('2026-10-01T04:00:00.000Z'),
    };
    const everywhere = await oversight().incomeReport(
      range,
      await administrator(),
    );
    const centro = await oversight().incomeReport(
      { ...range, branchId: deterministicId('branch:centro') },
      await administrator(),
    );

    const equipetrol = await oversight().incomeReport(
      { ...range, branchId: deterministicId('branch:equipetrol') },
      await administrator(),
    );

    // The fixtures' one confirmed Payment is Valeria's cash at Centro.
    expect(everywhere.byMethod.cash).toBeGreaterThan(0);
    expect(everywhere.totalCentavos).toBe(
      everywhere.byMethod.cash +
        everywhere.byMethod.transfer +
        everywhere.byMethod.credit_only,
    );
    expect(everywhere.byKind.plan + everywhere.byKind.evaluation).toBe(
      everywhere.totalCentavos,
    );
    expect(centro.byMethod).toEqual({
      cash: everywhere.byMethod.cash,
      transfer: 0,
      credit_only: 0,
    });
    expect(equipetrol.totalCentavos).toBe(0);
    expect(everywhere.months.map((month) => month.month)).toContain(
      '2026-08-01',
    );
  });
});
