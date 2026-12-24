import { createPrismaCourtesyAccess } from '../../src/booking/payments/prisma-courtesy-access';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import { randomUUID } from 'node:crypto';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import { createFounderMembershipJob } from '../../src/booking/payments/founder-membership-job';
import {
  startFreezeMovesWorld,
  type FreezeMovesWorld,
} from './freeze-moves-test-support';
import { at, today } from './health-pause-test-support';

// booking ADR-0008 and ADR-0017 (owner 2026-12-22): the studio's own pauses
// never cost a founder her place.
describe('a founder whose gap was made by the pauses', () => {
  let world: FreezeMovesWorld;
  let number = 20;

  beforeAll(async () => {
    world = await startFreezeMovesWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });

  const after = (hours: number) =>
    new Date(today.getTime() + hours * 3_600_000);

  const founder = async (
    known: string | Awaited<ReturnType<typeof world.newClient>>,
    [startsOn, endsOn]: [string, string] = ['2026-09-01', '2026-09-30'],
  ) => {
    const client =
      typeof known === 'string' ? await world.newClient(known) : known;
    const plan = await world.sell(client.clientId, startsOn, endsOn);
    number += 1;
    const { id } = await world.prisma.founderMembership.create({
      data: { clientId: client.clientId, number, since: at('2026-09-01') },
    });
    const status = async () =>
      (
        await world.prisma.founderMembership.findUniqueOrThrow({
          where: { id },
        })
      ).status;
    const branch = await world.prisma.branch.findFirstOrThrow({
      where: { name: 'Centro' },
    });
    const sale = (firstDay: string) => ({
      clientId: client.clientId,
      planId: plan.planId,
      branchId: branch.id,
      startsOn: firstDay,
    });
    const payCash = (firstDay: string, now: Date) =>
      world
        .commands(now)
        .recordCashPayment(sale(firstDay), world.administrator, randomUUID());
    const sendTransfer = async (firstDay: string, now: Date) => {
      const receipt = await world.readyReceipt(world.assistant.accountId);
      return world
        .commands(now)
        .recordFrontDeskTransfer(
          { ...sale(firstDay), imageAssetId: receipt.id },
          world.assistant,
          randomUUID(),
        );
    };
    // The plan ends on 7 October with the Freeze, and on the 3rd without it.
    const freeze = async () => {
      const { id: freezeId } = await world.ask(
        client,
        plan,
        '2026-09-23',
        '2026-09-29',
      );
      await world.approve(freezeId);
    };
    const pauseForHealth = (now: Date) =>
      world.grant(client.clientId, '2026-09-23', '2026-09-25', { now });
    return {
      id,
      client,
      status,
      freeze,
      payCash,
      sendTransfer,
      pauseForHealth,
    };
  };

  const voidSale = (paymentId: string) =>
    createPrismaVoidPayment(world.prisma).voidPayment({
      paymentId,
      reason: 'Error',
      actor: {
        accountId: world.administrator.accountId,
        role: 'ADMINISTRATOR',
        impersonationId: null,
      },
      now: after(3),
    });

  const nightly = (now: Date) =>
    createFounderMembershipJob(
      world.prisma,
      () => now,
      recordNotification,
    ).execute();

  it('keeps her place with the next plan already paid', async () => {
    const { client, status, freeze, payCash, pauseForHealth } =
      await founder('Pagada');
    await freeze();
    // Four weeks after the plan ends, the latest day she may choose.
    await payCash('2026-11-04', after(1));
    await pauseForHealth(after(2));
    await expect(world.datesOf(client)).resolves.toEqual([
      '2026-09-01 → 2026-10-03',
      expect.stringMatching(/^2026-11-04/),
    ]);

    for (const night of ['2026-09-22', '2026-10-12', '2026-11-05']) {
      await nightly(at(night));
      await expect(status()).resolves.toBe('ACTIVE');
    }
  });

  it('keeps it when that health pause goes to the next plan', async () => {
    const { status, freeze, payCash, pauseForHealth } =
      await founder('Pausa que cambia');
    await freeze();
    await payCash('2026-11-04', after(1));
    const { id } = await pauseForHealth(after(2));
    const now = at('2026-09-22');
    // The first plan ends on 30 September again; the next one stays.
    await world.pauses(now).change(
      {
        id,
        startsOn: new Date('2026-11-06T00:00:00.000Z'),
        endsOn: new Date('2026-11-10T00:00:00.000Z'),
        version: 1,
      },
      world.administrator,
    );

    await nightly(at('2026-09-23'));

    await expect(status()).resolves.toBe('ACTIVE');
  });

  it('keeps it when the pause that took the Freeze is on an earlier plan', async () => {
    const { client, status, payCash } = await founder('Dos planes', [
      '2026-06-18',
      '2026-09-15',
    ]);
    const current = await world.sell(
      client.clientId,
      '2026-09-16',
      '2026-12-14',
    );
    const { id } = await world.ask(client, current, '2026-09-23', '2026-10-07');
    await world.approve(id);
    await payCash('2027-01-26', after(1));
    await world.grant(client.clientId, '2026-09-15', '2026-09-23', {
      now: after(2),
    });
    await expect(world.datesOf(client)).resolves.toEqual([
      '2026-06-18 → 2026-09-24',
      '2026-09-25 → 2026-12-23',
      expect.stringMatching(/^2027-01-26/),
    ]);

    await nightly(at('2026-09-26'));

    await expect(status()).resolves.toBe('ACTIVE');
  });

  it('keeps it, and her price, with a transfer still in review', async () => {
    const { status, freeze, sendTransfer, pauseForHealth } =
      await founder('En revisión');
    await freeze();
    const { id: paymentId } = await sendTransfer('2026-11-04', after(1));
    await pauseForHealth(after(2));
    await nightly(at('2026-09-22'));
    await expect(status()).resolves.toBe('ACTIVE');

    await world
      .commands(at('2026-09-23'))
      .confirmTransfer({ paymentId }, world.administrator);

    await expect(status()).resolves.toBe('ACTIVE');
    await expect(
      world.prisma.payment.findUniqueOrThrow({
        where: { id: paymentId },
        select: { state: true, discountReason: true },
      }),
    ).resolves.toEqual({ state: 'CONFIRMED', discountReason: 'founder' });
  });

  it('loses it when she really renewed late', async () => {
    const { status, freeze, sendTransfer, pauseForHealth } =
      await founder('Tarde');
    await freeze();
    await pauseForHealth(after(2));
    // The plan ended on 3 October, so the 11th is the last start that keeps
    // it. She buys on the 10th, for the 14th: nobody confirmed it yet, and she
    // could still buy in time (audit finding 4-28).
    await sendTransfer('2026-10-14', at('2026-10-10'));

    await nightly(at('2026-10-10'));
    await expect(status()).resolves.toBe('ACTIVE');

    await nightly(at('2026-10-12'));
    await expect(status()).resolves.toBe('LOST');
  });

  it('loses it when a voided sale made the gap', async () => {
    const { client, status, payCash, pauseForHealth } = await founder(
      'Anulada',
      ['2026-06-18', '2026-09-15'],
    );
    const current = await world.sell(
      client.clientId,
      '2026-09-16',
      '2026-10-15',
    );
    await payCash('2026-11-12', after(1));
    await pauseForHealth(after(2));
    await voidSale(current.paymentId!);

    await nightly(at('2026-09-22'));

    await expect(status()).resolves.toBe('LOST');
  });

  it('keeps it when what was voided is a courtesy', async () => {
    const client = await world.newClient('Cortesía anulada');
    const courtesy = await createPrismaCourtesyAccess(world.prisma, {
      now: () => at('2026-08-01'),
    }).grant(
      { clientId: client.clientId, endsOn: new Date('2026-08-10T00:00:00Z') },
      world.administrator,
      randomUUID(),
    );
    const { status, freeze, payCash, pauseForHealth } = await founder(client);
    await freeze();
    await payCash('2026-11-04', after(1));
    await pauseForHealth(after(2));
    await voidSale(courtesy.id);

    await nightly(at('2026-09-22'));

    await expect(status()).resolves.toBe('ACTIVE');
  });

  it('does not cover a sale made while the place was lost', async () => {
    const { id, status, freeze, payCash, pauseForHealth } =
      await founder('Recuperada');
    await freeze();
    await payCash('2026-11-04', after(1));
    await pauseForHealth(after(2));
    // As when a health pause gives a lost place back.
    await world.prisma.auditRecord.create({
      data: {
        actionCode: 'founder_membership.recovered',
        outcome: 'SUCCEEDED',
        actorKind: 'ACCOUNT',
        actorAccountId: world.administrator.accountId,
        actorRole: 'ADMINISTRATOR',
        targetType: 'founder_membership',
        targetId: id,
        correlationId: id,
        occurredAt: after(2),
        metadata: {},
      },
    });

    await nightly(at('2026-09-22'));

    await expect(status()).resolves.toBe('LOST');
  });

  it('loses it when nothing but her wait made the gap', async () => {
    const { status, freeze } = await founder('Sin renovar');
    await freeze();
    // The plan ends on 7 October: seven days are allowed.
    await nightly(at('2026-10-15'));
    await expect(status()).resolves.toBe('ACTIVE');
    await nightly(at('2026-10-16'));
    await expect(status()).resolves.toBe('LOST');
  });
});
