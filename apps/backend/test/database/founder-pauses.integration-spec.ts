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

  const founder = async (name: string) => {
    const client = await world.newClient(name);
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-09-30');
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
    const sale = (startsOn: string) => ({
      clientId: client.clientId,
      planId: plan.planId,
      branchId: branch.id,
      startsOn,
    });
    const payCash = (startsOn: string, now: Date) =>
      world
        .commands(now)
        .recordCashPayment(sale(startsOn), world.administrator, randomUUID());
    const sendTransfer = async (startsOn: string, now: Date) => {
      const receipt = await world.readyReceipt(world.assistant.accountId);
      return world
        .commands(now)
        .recordFrontDeskTransfer(
          { ...sale(startsOn), imageAssetId: receipt.id },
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
    return { client, status, freeze, payCash, sendTransfer, pauseForHealth };
  };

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
    // The plan ended on 3 October. She buys on the 10th, for the 14th.
    await sendTransfer('2026-10-14', at('2026-10-10'));

    await nightly(at('2026-10-10'));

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
