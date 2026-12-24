import { randomUUID } from 'node:crypto';
import { PrismaBookingCommands } from '../../src/booking/commands/prisma-booking-commands';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import {
  startFreezeMovesWorld,
  type FreezeMovesWorld,
} from './freeze-moves-test-support';
import { at, dates, today } from './health-pause-test-support';
import { plan as eightClasses } from './payment-lifecycle-test-support';

// Audit findings 4-15, 4-16 and 4-17: a renewal bought with no classes left
// cuts her plan before a pause already written for later days.
describe('a renewal bought before a pause that is already written', () => {
  let world: FreezeMovesWorld;
  let branchId: string;

  beforeAll(async () => {
    world = await startFreezeMovesWorld();
    ({ branchId } = await world.prisma.session.findFirstOrThrow({
      select: { branchId: true },
    }));
  });
  afterAll(() => world?.stop());

  type Client = Awaited<ReturnType<FreezeMovesWorld['newClient']>>;

  const renewInCash = async (
    client: Client,
    startsOn: string,
    now = today,
  ): Promise<string> =>
    (
      await world.commands(now).recordCashPayment(
        {
          clientId: client.clientId,
          planId: eightClasses.id,
          branchId,
          startsOn,
        },
        world.administrator,
        randomUUID(),
      )
    ).id;

  const renewByTransfer = async (client: Client, startsOn: string) => {
    const buyer = world.commands(today);
    const intent = await buyer.createPurchaseIntent(
      { planId: eightClasses.id, startsOn },
      client,
      randomUUID(),
    );
    const receipt = await world.readyReceipt(client.accountId);
    await buyer.attachReceipt(
      { purchaseIntentId: intent.id, imageAssetId: receipt.id },
      client,
      randomUUID(),
    );
    const payment = await buyer.submitTransfer(
      { purchaseIntentId: intent.id },
      client,
      randomUUID(),
    );
    await world
      .commands(today)
      .confirmTransfer({ paymentId: payment.id }, world.administrator);
    return payment.id;
  };

  const voidSale = (paymentId: string, now = today) =>
    createPrismaVoidPayment(world.prisma).voidPayment({
      paymentId,
      reason: 'Error',
      actor: {
        accountId: world.administrator.accountId,
        role: 'ADMINISTRATOR',
        impersonationId: null,
      },
      now,
    });

  const book = async (client: Client, date: string, now: Date) =>
    new PrismaBookingCommands(
      world.prisma,
      () => now,
      recordNotification,
    ).create({ sessionId: (await world.session(date)).id }, client);

  const spendClasses = (subscriptionId: string) =>
    world.prisma.subscription.update({
      where: { id: subscriptionId },
      data: { remainingClassAllowance: 0 },
    });

  /** 1 Sep to 15 Oct, paused 5 to 24 Oct (to 4 Nov), with no classes left. */
  const pausedAhead = async (name: string) => {
    const client = await world.newClient(name);
    const plan = await world.sell(
      client.clientId,
      '2026-09-01',
      '2026-10-15',
      1,
    );
    const { id } = await world.grant(
      client.clientId,
      '2026-10-05',
      '2026-10-24',
    );
    await spendClasses(plan.id);
    return { client, pauseId: id };
  };

  it.each(['cash', 'transfer'])(
    'gives the new plan the days of the pause (%s)',
    async (method) => {
      const { client } = await pausedAhead(`Lleva ${method}`);
      await (method === 'cash' ? renewInCash : renewByTransfer)(
        client,
        '2026-09-25',
      );
      expect(await world.datesOf(client)).toEqual([
        '2026-09-01 → 2026-09-24',
        '2026-09-25 → 2026-11-13',
      ]);
    },
  );

  it('changes, ends and takes off that pause on the new plan', async () => {
    const changed = await pausedAhead('Cambia');
    await renewInCash(changed.client, '2026-09-25');
    await world.pauses().change(
      {
        id: changed.pauseId,
        ...dates('2026-10-05', '2026-10-30'),
        version: 1,
      },
      world.administrator,
    );
    expect((await world.datesOf(changed.client))[1]).toBe(
      '2026-09-25 → 2026-11-19',
    );

    const ended = await pausedAhead('Termina');
    await renewInCash(ended.client, '2026-09-25');
    await world
      .pauses(at('2026-10-10'))
      .end({ id: ended.pauseId, version: 1 }, world.administrator);
    expect((await world.datesOf(ended.client))[1]).toBe(
      '2026-09-25 → 2026-10-29',
    );

    const removed = await pausedAhead('Quita');
    await renewInCash(removed.client, '2026-09-25');
    await world
      .pauses()
      .end({ id: removed.pauseId, version: 1 }, world.administrator);
    expect(await world.datesOf(removed.client)).toEqual([
      '2026-09-01 → 2026-09-24',
      '2026-09-25 → 2026-10-24',
    ]);
  });

  it('gives the pause back when the renewal is voided', async () => {
    const { client, pauseId } = await pausedAhead('Anula');
    const paymentId = await renewInCash(client, '2026-09-25');
    await world.pauses().change(
      {
        id: pauseId,
        ...dates('2026-10-05', '2026-10-30'),
        version: 1,
      },
      world.administrator,
    );
    await voidSale(paymentId);
    expect((await world.datesOf(client))[0]).toBe('2026-09-01 → 2026-11-10');
    await world.pauses().end({ id: pauseId, version: 2 }, world.administrator);
    expect((await world.datesOf(client))[0]).toBe('2026-09-01 → 2026-10-15');
  });

  it('gives the new plan only the days left of a running pause', async () => {
    const client = await world.newClient('En curso');
    const plan = await world.sell(
      client.clientId,
      '2026-09-01',
      '2026-10-15',
      1,
    );
    const { id } = await world.grant(
      client.clientId,
      '2026-09-16',
      '2026-09-30',
    );
    await spendClasses(plan.id);
    const paymentId = await renewInCash(client, '2026-09-21');
    expect(await world.datesOf(client)).toEqual([
      '2026-09-01 → 2026-09-20',
      '2026-09-21 → 2026-10-30',
    ]);
    await voidSale(paymentId);
    expect((await world.datesOf(client))[0]).toBe('2026-09-01 → 2026-10-30');
    expect(
      await world.prisma.healthPause.findMany({
        where: { clientId: client.clientId, deletedAt: null },
        select: { id: true, startsOn: true, endsOn: true },
      }),
    ).toEqual([{ id, ...dates('2026-09-16', '2026-09-30') }]);
  });

  it('never moves the renewal with a pause left before it', async () => {
    const client = await world.newClient('Antes');
    const plan = await world.sell(
      client.clientId,
      '2026-09-01',
      '2026-10-15',
      1,
    );
    const { id } = await world.grant(
      client.clientId,
      '2026-09-23',
      '2026-09-26',
    );
    await spendClasses(plan.id);
    await renewInCash(client, '2026-09-30');
    const after = ['2026-09-01 → 2026-09-29', '2026-09-30 → 2026-10-29'];
    expect(await world.datesOf(client)).toEqual(after);
    await world
      .pauses()
      .change(
        { id, ...dates('2026-09-23', '2026-09-24'), version: 1 },
        world.administrator,
      );
    expect(await world.datesOf(client)).toEqual(after);
    await world.pauses().end({ id, version: 2 }, world.administrator);
    expect(await world.datesOf(client)).toEqual(after);
  });

  it('carries an approved Freeze, and gives it back with a void', async () => {
    const freeze = dates('2026-10-05', '2026-10-14');
    const renewed = async (name: string) => {
      const client = await world.newClient(name);
      const plan = await world.sell(
        client.clientId,
        '2026-09-01',
        '2026-11-29',
        0,
      );
      const { id } = await world.ask(client, plan, '2026-10-05', '2026-10-14');
      await world.approve(id);
      const paymentId = await renewInCash(client, '2026-09-25');
      return { client, plan, id, paymentId };
    };
    const used = await renewed('Quincena usada');
    expect(await world.datesOf(used.client)).toEqual([
      '2026-09-01 → 2026-09-24',
      '2026-09-25 → 2026-11-03',
    ]);
    await expect(
      book(used.client, '2026-10-26', at('2026-10-20')),
    ).resolves.toBeDefined();

    const { client, plan, id, paymentId } = await renewed('Quincena anulada');
    await voidSale(paymentId);
    expect((await world.datesOf(client))[0]).toBe('2026-09-01 → 2026-12-09');
    await expect(
      world.prisma.freeze.findUniqueOrThrow({ where: { id } }),
    ).resolves.toMatchObject({
      subscriptionId: plan.id,
      state: 'APPROVED',
      ...freeze,
    });
  });

  it('agrees with a pause given, changed or taken off at the same moment', async () => {
    const usual = '2026-09-25 → 2026-10-24';
    for (let round = 0; round < 6; round += 1) {
      const { client, pauseId } = await pausedAhead(`A la vez ${round}`);
      const change = world
        .pauses()
        .change(
          { id: pauseId, ...dates('2026-10-05', '2026-10-30'), version: 1 },
          world.administrator,
        );
      await Promise.all([renewInCash(client, '2026-09-25'), change]);
      expect((await world.datesOf(client))[1]).toBe('2026-09-25 → 2026-11-19');

      const other = await pausedAhead(`Quitada a la vez ${round}`);
      await Promise.all([
        renewInCash(other.client, '2026-09-25'),
        world
          .pauses()
          .end({ id: other.pauseId, version: 1 }, world.administrator),
      ]);
      expect((await world.datesOf(other.client))[1]).toBe(usual);

      const third = await pausedAhead(`Anulada a la vez ${round}`);
      const paymentId = await renewInCash(third.client, '2026-09-25');
      await Promise.all([
        voidSale(paymentId),
        world
          .pauses()
          .end({ id: third.pauseId, version: 1 }, world.administrator),
      ]);
      expect((await world.datesOf(third.client))[0]).toBe(
        '2026-09-01 → 2026-10-15',
      );
    }
  });
});
