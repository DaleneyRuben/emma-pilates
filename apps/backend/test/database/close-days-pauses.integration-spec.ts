import { randomUUID } from 'node:crypto';
import { createFounderMembershipJob } from '../../src/booking/payments/founder-membership-job';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import {
  startCloseDaysWorld,
  type CloseDaysWorld,
} from './close-days-test-support';
import { at, dates, day, today } from './health-pause-test-support';
import { plan as eightClasses } from './payment-lifecycle-test-support';

const first = '2026-10-05';
const last = '2026-10-07';

describe('closing days around pauses, the discount and a void', () => {
  let world: CloseDaysWorld;

  beforeAll(async () => {
    world = await startCloseDaysWorld();
  });
  afterEach(() => world.forgetClosures());
  afterAll(async () => {
    await world?.stop();
  });

  const clientWith = async (name: string) => {
    const client = await world.newClient(name);
    const plan = await world.sell(client.clientId, '2026-09-10', '2026-12-08');
    return { ...client, plan };
  };
  // Ten paused days, 2 to 11 October, with the three closed ones inside.
  const pause = (clientId: string) =>
    world.grant(clientId, '2026-10-02', '2026-10-11');

  it('never adds the days a health pause already gives, in either order', async () => {
    const pausedFirst = await clientWith('Pausa y cierre');
    await pause(pausedFirst.clientId);
    const result = await world.close(first, last);
    const closedFirst = await clientWith('Cierre y pausa');
    // As if it had been there when the studio closed.
    await world.prisma.subscription.update({
      where: { id: closedFirst.plan.id },
      data: { endsOn: day('2026-12-11') },
    });
    await pause(closedFirst.clientId);
    for (const { clientId } of [pausedFirst, closedFirst]) {
      await expect(world.termsOf(clientId)).resolves.toEqual([
        '2026-09-10 → 2026-12-18',
      ]);
    }
    expect(
      result.unreachedClients.map(({ clientId }) => clientId),
    ).not.toContain(pausedFirst.clientId);
  });

  it('keeps the closed days when that pause is taken off', async () => {
    const client = await clientWith('Pausa quitada');
    const { id } = await pause(client.clientId);
    await world.close(first, last);
    await world.pauses().end({ id, version: 1 }, world.administrator);
    await expect(world.termsOf(client.clientId)).resolves.toEqual([
      '2026-09-10 → 2026-12-11',
    ]);
  });

  it('adds only the closed days outside a pause', async () => {
    const client = await clientWith('Pausa a medias');
    await world.grant(client.clientId, '2026-10-06', '2026-10-15');
    await world.close(first, last);
    // Ten paused days and the 5th.
    await expect(world.termsOf(client.clientId)).resolves.toEqual([
      '2026-09-10 → 2026-12-19',
    ]);
  });

  it('never adds the days of a normal pause twice', async () => {
    const client = await clientWith('Pausa normal');
    await world.freeze(client.plan, 'APPROVED', '2026-10-02', '2026-10-11');
    await world.prisma.subscription.update({
      where: { id: client.plan.id },
      data: { endsOn: day('2026-12-18') },
    });
    await world.close(first, last);
    await expect(world.termsOf(client.clientId)).resolves.toEqual([
      '2026-09-10 → 2026-12-18',
    ]);
  });

  it('approves a normal pause without giving the closed days again', async () => {
    const client = await clientWith('Pausa pedida');
    await world.close(first, last);
    const freeze = await world.freeze(
      client.plan,
      'REQUESTED',
      '2026-10-02',
      '2026-10-11',
    );
    await world
      .commands(today)
      .decideFreeze(
        { freezeId: freeze.id, decision: 'approved' },
        world.administrator,
      );
    await expect(world.termsOf(client.clientId)).resolves.toEqual([
      '2026-09-10 → 2026-12-18',
    ]);
  });

  it('does not count the closed days in the limit that keeps the discount', async () => {
    const founder = async (name: string) => {
      const client = await world.newClient(name);
      // Eight days without a plan on the 13th: one more than allowed.
      await world.sell(client.clientId, '2026-09-05', '2026-10-04');
      const { id } = await world.prisma.founderMembership.create({
        data: {
          clientId: client.clientId,
          number: 900,
          since: at('2026-09-05'),
        },
      });
      return async () =>
        (
          await world.prisma.founderMembership.findUniqueOrThrow({
            where: { id },
            select: { status: true },
          })
        ).status;
    };
    const runOn = (date: string) =>
      createFounderMembershipJob(
        world.prisma,
        () => at(date),
        recordNotification,
      ).execute();
    const status = await founder('Con descuento');
    await world.close(first, last);
    await runOn('2026-10-15');
    await expect(status()).resolves.toBe('ACTIVE');
    await runOn('2026-10-16');
    await expect(status()).resolves.toBe('LOST');
  });

  it('gives a plan its days back when the sale that cut it is voided', async () => {
    const client = await world.newClient('Venta anulada');
    await world.sell(client.clientId, '2026-09-01', '2026-10-15', 0);
    const { id: paymentId } = await world.commands(today).recordCashPayment(
      {
        clientId: client.clientId,
        planId: eightClasses.id,
        branchId: world.branchId,
      },
      world.administrator,
      randomUUID(),
    );
    // Once the sale had cut it.
    await world.close(first, last, {
      now: new Date(today.getTime() + 1_800_000),
    });
    await createPrismaVoidPayment(world.prisma).voidPayment({
      paymentId,
      reason: 'Error',
      actor: {
        accountId: world.administrator.accountId,
        role: 'ADMINISTRATOR',
        impersonationId: null,
      },
      now: new Date(today.getTime() + 3_600_000),
    });
    const old = await world.prisma.subscription.findFirstOrThrow({
      where: { clientId: client.clientId, endedByVoid: false },
      select: { startsOn: true, endsOn: true },
    });
    expect(old).toEqual(dates('2026-09-01', '2026-10-18'));
  });
});
