import { randomUUID } from 'node:crypto';
import { describeSubscription } from '../../src/booking/client/client-subscription';
import { clientSubscriptionFreezeReads } from '../../src/booking/client/client-subscription-freeze-reads';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import { boliviaDate } from '../../src/time/bolivia-time';
import {
  codeOf,
  startFreezeMovesWorld,
  type FreezeMovesWorld,
} from './freeze-moves-test-support';
import { at, today } from './health-pause-test-support';

const day = (instant: Date) => boliviaDate(instant).toISOString().slice(0, 10);

// booking ADR-0010 and ADR-0017: what the Freeze moved after its plan comes
// back when a health pause takes the Freeze away.
describe('a health pause over a Freeze that moved the next plan', () => {
  let world: FreezeMovesWorld;

  beforeAll(async () => {
    world = await startFreezeMovesWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });

  const paused = async (name: string) => {
    const client = await world.newClient(name);
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    await world.sell(client.clientId, '2026-10-01', '2026-10-30');
    const { id } = await world.ask(client, plan, '2026-09-23', '2026-09-29');
    const confirm = async () => {
      await world.approve(id);
      return world.datesOf(client);
    };
    return { client, plan, confirm };
  };

  const pausedWithoutNext = async (name: string) => {
    const client = await world.newClient(name);
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    const { id } = await world.ask(client, plan, '2026-09-23', '2026-09-29');
    return { client, plan, confirm: () => world.approve(id) };
  };

  it('brings the next plan back by the days that no longer count', async () => {
    const { client, confirm } = await paused('De viaje a enferma');
    const frozen = await confirm();
    expect(frozen).toEqual([
      '2026-09-01 → 2026-10-07',
      '2026-10-08 → 2026-11-06',
    ]);

    // Three days for her health instead of the seven she had.
    const { id } = await world.grant(
      client.clientId,
      '2026-09-23',
      '2026-09-25',
    );
    await expect(world.datesOf(client)).resolves.toEqual([
      '2026-09-01 → 2026-10-03',
      '2026-10-04 → 2026-11-02',
    ]);

    // Taken off, the seven days come back.
    await world.pauses().end({ id, version: 1 }, world.administrator);
    await expect(world.datesOf(client)).resolves.toEqual(frozen);
  });

  // Audit finding 4-24: taken off the day both begin, nothing was used yet.
  it('gives back a Freeze that begins the day the pause is taken off', async () => {
    const client = await world.newClient('Quitada el mismo día');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-11-29');
    const { id: freezeId } = await world.ask(
      client,
      plan,
      day(today),
      '2026-09-27',
    );
    await world.approve(freezeId);
    const frozen = await world.datesOf(client);

    const { id } = await world.grant(client.clientId, day(today), '2026-09-24');
    await world.pauses().end({ id, version: 1 }, world.administrator);

    await expect(world.datesOf(client)).resolves.toEqual(frozen);
    await expect(
      world.prisma.freeze.findUniqueOrThrow({ where: { id: freezeId } }),
    ).resolves.toMatchObject({ state: 'APPROVED' });
  });

  it('leaves it where it was sold when the pause does not come back', async () => {
    const { client, plan, confirm } = await paused('No vuelve');
    await confirm();
    const { id } = await world.grant(
      client.clientId,
      '2026-09-23',
      '2026-09-25',
    );
    // She books on a day the Freeze had: it cannot be restored.
    await world.book(plan, '2026-09-28');

    await world.pauses().end({ id, version: 1 }, world.administrator);

    await expect(world.datesOf(client)).resolves.toEqual([
      '2026-09-01 → 2026-09-30',
      '2026-10-01 → 2026-10-30',
    ]);
  });

  it('brings back a sale still to confirm the same way', async () => {
    const client = await world.newClient('Venta y salud');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    const confirm = await world.sendTransfer(
      client,
      new Date(today.getTime() - 60_000),
    );
    const { id } = await world.ask(client, plan, '2026-09-23', '2026-09-29');
    await world.approve(id);
    await world.grant(client.clientId, '2026-09-23', '2026-09-25');

    await expect(confirm(today)).resolves.toBe('2026-10-04');
  });

  it('brings it back by the days a pause cut short', async () => {
    const client = await world.newClient('Cortada');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    await world.sell(client.clientId, '2026-10-01', '2026-10-30');
    const { id } = await world.ask(client, plan, '2026-09-22', '2026-09-28');
    await world.approve(id);

    // The Freeze keeps its first two days; the pause gives two more.
    await world.grant(client.clientId, '2026-09-24', '2026-09-25', {
      now: at('2026-09-23'),
    });
    await expect(world.datesOf(client)).resolves.toEqual([
      '2026-09-01 → 2026-10-04',
      '2026-10-05 → 2026-11-03',
    ]);
  });

  it('starts a sale sent meanwhile after the Freeze that came back', async () => {
    const { client, confirm } = await pausedWithoutNext('Vuelve y choca');
    await confirm();
    const { id } = await world.grant(
      client.clientId,
      '2026-09-23',
      '2026-09-25',
    );
    const confirmSale = await world.sendTransfer(client);
    await world.pauses().end({ id, version: 1 }, world.administrator);

    await expect(confirmSale(today)).resolves.toBe('2026-10-08');
  });

  it('keeps a sale inside its window when the Freeze is gone', async () => {
    const { client, plan, confirm } = await pausedWithoutNext('Ventana');
    await confirm();
    const buyer = world.commands(today);
    const receipt = await world.readyReceipt(world.assistant.accountId);
    const centro = await world.prisma.branch.findFirstOrThrow({
      where: { name: 'Centro' },
    });
    // Four weeks after the plan ends, the latest she may choose.
    const { id: paymentId } = await buyer.recordFrontDeskTransfer(
      {
        clientId: client.clientId,
        planId: plan.planId,
        branchId: centro.id,
        imageAssetId: receipt.id,
        startsOn: '2026-11-04',
      },
      world.assistant,
      randomUUID(),
    );
    const { id } = await world.grant(
      client.clientId,
      '2026-09-23',
      '2026-09-25',
    );
    // She books on a day the Freeze had: it cannot be restored.
    await world.book(plan, '2026-09-28');
    await world.pauses().end({ id, version: 1 }, world.administrator);

    await buyer.confirmTransfer({ paymentId }, world.administrator);
    expect((await world.datesOf(client))[1].slice(0, 10)).toBe('2026-10-28');
  });

  it('follows a pause that ended early when it was sold during it', async () => {
    const { client, confirm } = await pausedWithoutNext('Compró en pausa');
    await confirm();
    // The plan ends on 20 October: 20 paused days, none of the Freeze's.
    const { id } = await world.grant(
      client.clientId,
      '2026-09-23',
      '2026-10-12',
    );
    const confirmSale = await world.sendTransfer(client);
    await expect(confirmSale(today)).resolves.toBe('2026-10-21');

    const change = (endsOn: string, version: number) =>
      world.pauses().change(
        {
          id,
          startsOn: new Date('2026-09-23T00:00:00.000Z'),
          endsOn: new Date(`${endsOn}T00:00:00.000Z`),
          version,
        },
        world.administrator,
      );
    const next = async () => (await world.datesOf(client))[1].slice(0, 10);
    await change('2026-09-25', 1);
    await expect(next()).resolves.toBe('2026-10-04');
    await change('2026-10-02', 2);
    await expect(next()).resolves.toBe('2026-10-11');
    await change('2026-09-25', 3);
    await expect(next()).resolves.toBe('2026-10-04');
  });

  it('leaves nothing moved when the paused sale is voided', async () => {
    const { client, plan, confirm } = await paused('Venta anulada');
    await confirm();
    await world.grant(client.clientId, '2026-09-23', '2026-09-25');

    await createPrismaVoidPayment(world.prisma).voidPayment({
      paymentId: plan.paymentId!,
      reason: 'Error',
      actor: {
        accountId: world.administrator.accountId,
        role: 'ADMINISTRATOR',
        impersonationId: null,
      },
      now: today,
    });

    expect((await world.datesOf(client))[1]).toBe('2026-10-01 → 2026-10-30');
  });

  it('leaves in place a next plan an older approval never moved', async () => {
    const client = await world.newClient('Aprobada antes');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-10-07');
    await world.sell(client.clientId, '2026-10-10', '2026-11-08');
    await world.freeze(plan, 'APPROVED', '2026-09-23', '2026-09-29');

    await world.grant(client.clientId, '2026-09-23', '2026-09-25');

    await expect(world.datesOf(client)).resolves.toEqual([
      '2026-09-01 → 2026-10-03',
      '2026-10-10 → 2026-11-08',
    ]);
  });

  describe('on the next plan', () => {
    const reads = () =>
      clientSubscriptionFreezeReads(world.prisma, () => today);
    const myPlan = (client: { clientId: string }, plan: { id: string }) =>
      describeSubscription(client.clientId, {
        ...reads(),
        today,
        findActiveSubscription: () =>
          Promise.resolve({
            id: plan.id,
            planNameSnapshot: '8 clases',
            planName: '8 clases',
            extraClassesLine: null,
            extraClasses: 0,
            originalClassAllowance: 24,
            remainingClassAllowance: 5,
            startsOn: new Date('2026-09-01T00:00:00.000Z'),
            endsOn: new Date('2026-09-30T00:00:00.000Z'),
          }),
        findLatestSubscription: () => Promise.resolve(null),
        findFutureSubscription: () => Promise.resolve(null),
      });
    const twoPlans = async (name: string) => {
      const client = await world.newClient(name);
      const plan = await world.sell(
        client.clientId,
        '2026-09-01',
        '2026-09-30',
      );
      await world.sell(client.clientId, '2026-10-01', '2026-10-30');
      return { client, plan };
    };

    it('stops offering a Freeze of the current plan', async () => {
      const { client, plan } = await twoPlans('Salud en el próximo');
      await expect(myPlan(client, plan)).resolves.toMatchObject({
        canRequestFreeze: true,
      });
      const pause = await world.grant(
        client.clientId,
        '2026-10-05',
        '2026-10-09',
      );
      await expect(myPlan(client, plan)).resolves.toMatchObject({
        canRequestFreeze: false,
      });

      await world
        .pauses()
        .end({ id: pause.id, version: 1 }, world.administrator);
      await expect(myPlan(client, plan)).resolves.toMatchObject({
        canRequestFreeze: true,
      });
    });

    it('refuses a request that an old screen still sends', async () => {
      const { client, plan } = await twoPlans('Pidió después');
      await world.grant(client.clientId, '2026-10-05', '2026-10-09');

      await expect(
        codeOf(world.ask(client, plan, '2026-09-23', '2026-09-27')),
      ).resolves.toBe('freeze_not_allowed');
    });

    it('withdraws the request that was waiting, and moves nothing', async () => {
      const { client, plan } = await twoPlans('Pidió antes');
      const { id } = await world.ask(client, plan, '2026-09-23', '2026-09-27');
      const stateOf = () =>
        world.prisma.freeze.findUniqueOrThrow({
          where: { id },
          select: { state: true },
        });

      // Whoever grants it is told first.
      await expect(
        world.pauses().previewGrant(
          {
            clientId: client.clientId,
            startsOn: new Date('2026-10-05T00:00:00.000Z'),
            endsOn: new Date('2026-10-09T00:00:00.000Z'),
          },
          world.coordinator,
        ),
      ).resolves.toMatchObject({
        freezes: [
          {
            startsOn: new Date('2026-09-23T00:00:00.000Z'),
            effect: 'request_withdrawn',
          },
        ],
      });
      const pause = await world.grant(
        client.clientId,
        '2026-10-05',
        '2026-10-09',
      );

      await expect(stateOf()).resolves.toEqual({ state: 'WITHDRAWN' });
      await expect(world.movesOf(id)).resolves.toEqual([]);
      await expect(codeOf(world.approve(id))).resolves.not.toBe('resolved');
      await expect(
        world.prisma.notification.findMany({
          where: { accountId: client.accountId },
          select: { type: true },
        }),
      ).resolves.toEqual([{ type: 'plan_paused' }]);

      // It does not come back with the pause gone: she may ask again.
      await world
        .pauses()
        .end({ id: pause.id, version: 1 }, world.administrator);
      await expect(stateOf()).resolves.toEqual({ state: 'WITHDRAWN' });
      await expect(myPlan(client, plan)).resolves.toMatchObject({
        canRequestFreeze: true,
      });
    });
  });
});
