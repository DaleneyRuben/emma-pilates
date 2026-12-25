import { randomUUID } from 'node:crypto';
import { createLeftBehindClassesJob } from '../../src/booking/payments/left-behind-classes-job';
import { openGuestPass } from '../../src/booking/payments/open-guest-pass';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import {
  startCloseDaysWorld,
  type CloseDaysWorld,
} from './close-days-test-support';
import { at, today } from './health-pause-test-support';
import { plan as eightClasses } from './payment-lifecycle-test-support';

const minute = 60_000;

// Audit finding 4-05 (owner, 2026-12-23): a plan with no classes left, or a
// guest pass already used, never delays the plan that waits behind it.
describe('closing days on a plan with no classes left', () => {
  let world: CloseDaysWorld;

  beforeAll(async () => {
    world = await startCloseDaysWorld();
  });
  afterEach(() => world.forgetClosures());
  afterAll(async () => {
    await world?.stop();
  });

  /** An empty plan to 15 October, cut by a renewal paid today for the 25th. */
  const cutByRenewal = async (name: string) => {
    const client = await world.newClient(name);
    const old = await world.sell(
      client.clientId,
      '2026-09-01',
      '2026-10-15',
      0,
    );
    const { id: paymentId } = await world.commands(today).recordCashPayment(
      {
        clientId: client.clientId,
        planId: eightClasses.id,
        branchId: world.branchId,
        startsOn: '2026-09-25',
      },
      world.administrator,
      randomUUID(),
    );
    return { ...client, old, paymentId };
  };

  const closeAfter = (startsOn: string, endsOn: string) =>
    world.close(startsOn, endsOn, {
      now: new Date(today.getTime() + 5 * minute),
    });

  const voidSale = (paymentId: string) =>
    createPrismaVoidPayment(world.prisma).voidPayment({
      paymentId,
      reason: 'Error',
      actor: {
        accountId: world.administrator.accountId,
        role: 'ADMINISTRATOR',
        impersonationId: null,
      },
      now: new Date(today.getTime() + 60 * minute),
    });

  const endOf = async (id: string) =>
    (
      await world.prisma.subscription.findUniqueOrThrow({ where: { id } })
    ).endsOn
      .toISOString()
      .slice(0, 10);

  it('keeps the day she bought', async () => {
    const { clientId } = await cutByRenewal('Renueva el 25');
    const [, renewal] = await world.termsOf(clientId);
    await closeAfter('2026-09-23', '2026-09-24');
    await expect(world.termsOf(clientId)).resolves.toEqual([
      '2026-09-01 → 2026-09-24',
      renewal,
    ]);
  });

  it('gives the old plan the closed days too when the renewal is voided', async () => {
    const { old, paymentId } = await cutByRenewal('Anula la renovación');
    await closeAfter('2026-09-23', '2026-09-24');
    await voidSale(paymentId);
    await expect(endOf(old.id)).resolves.toBe('2026-10-17');
  });

  it('gives back every closed day of two closures, and the days of a pause once', async () => {
    const client = await world.newClient('Dos cierres y una pausa');
    const old = await world.sell(
      client.clientId,
      '2026-09-01',
      '2026-10-15',
      1,
    );
    await world.grant(client.clientId, '2026-09-22', '2026-09-22');
    await world.prisma.subscription.update({
      where: { id: old.id },
      data: { remainingClassAllowance: 0 },
    });
    const { id: paymentId } = await world.commands(today).recordCashPayment(
      {
        clientId: client.clientId,
        planId: eightClasses.id,
        branchId: world.branchId,
        startsOn: '2026-09-25',
      },
      world.administrator,
      randomUUID(),
    );
    await closeAfter('2026-09-23', '2026-09-23');
    await closeAfter('2026-09-24', '2026-09-24');
    await voidSale(paymentId);
    // One day of the pause and two closed ones.
    await expect(endOf(old.id)).resolves.toBe('2026-10-18');
  });

  it('gives the renewal only the closed days it covers', async () => {
    const { clientId } = await cutByRenewal('Cierre a caballo');
    const [, renewal] = await world.termsOf(clientId);
    const end = new Date(`${renewal.slice(-10)}T00:00:00.000Z`);
    await closeAfter('2026-09-24', '2026-09-26');
    await expect(world.termsOf(clientId)).resolves.toEqual([
      '2026-09-01 → 2026-09-24',
      `2026-09-25 → ${new Date(end.getTime() + 2 * 86_400_000).toISOString().slice(0, 10)}`,
    ]);
  });

  it('keeps the day of a next plan bought to start later, and fills the days between', async () => {
    const { clientId } = await world.newClient('Con un día entre medio');
    await world.sell(clientId, '2026-09-01', '2026-09-24', 0);
    await world.sell(clientId, '2026-09-26', '2026-10-25');
    await world.close('2026-09-23', '2026-09-24');
    await expect(world.termsOf(clientId)).resolves.toEqual([
      '2026-09-01 → 2026-09-25',
      '2026-09-26 → 2026-10-25',
    ]);
  });

  it('passes to the renewal a class the spent plan gets back later', async () => {
    const { clientId } = await world.newClient('Clase devuelta');
    const old = await world.sell(clientId, '2026-09-01', '2026-09-24', 0);
    const next = await world.sell(clientId, '2026-09-25', '2026-10-24');
    await world.close('2026-09-23', '2026-09-24');
    await world.prisma.subscription.update({
      where: { id: old.id },
      data: { remainingClassAllowance: 1 },
    });
    await createLeftBehindClassesJob(world.prisma, () =>
      at('2026-09-26'),
    ).execute();
    await expect(
      world.prisma.allowanceAdjustment.findMany({
        where: { subscriptionId: next.id },
        select: { classes: true },
      }),
    ).resolves.toEqual([{ classes: 1 }]);
  });

  it.each([
    ['with a class left', 1, false],
    ['whose last class the closure gives back', 0, true],
  ])('still moves the next plan behind one %s', async (name, left, booked) => {
    const { clientId } = await world.newClient(name);
    const old = await world.sell(clientId, '2026-09-01', '2026-09-24', left);
    await world.sell(clientId, '2026-09-25', '2026-10-24');
    if (booked) await world.book(old, '2026-09-23');
    await world.close('2026-09-23', '2026-09-24');
    await expect(world.termsOf(clientId)).resolves.toEqual([
      '2026-09-01 → 2026-09-26',
      '2026-09-27 → 2026-10-26',
    ]);
  });

  it('keeps the day of a transfer in review after a plan with no classes left', async () => {
    const client = await world.newClient('Transferencia para después');
    await world.sell(client.clientId, '2026-09-01', '2026-09-24', 1);
    const confirm = await world.sendTransfer(client);
    await world.prisma.subscription.updateMany({
      where: { clientId: client.clientId },
      data: { remainingClassAllowance: 0 },
    });
    await world.close('2026-09-23', '2026-09-24');
    await expect(confirm(at('2026-09-22'))).resolves.toBe('2026-09-25');
    await expect(world.termsOf(client.clientId)).resolves.toEqual([
      '2026-09-01 → 2026-09-24',
      expect.stringMatching(/^2026-09-25 →/),
    ]);
  });

  describe('a guest pass cut by the plan she bought', () => {
    const guestWithPlan = async (name: string) => {
      const guest = await world.newClient(name);
      const host = await world.newClient(`Anfitriona de ${name}`);
      await world.sell(host.clientId, '2026-09-10', '2026-10-20');
      await world.prisma.$transaction((transaction) =>
        openGuestPass(transaction, {
          hostClientId: host.clientId,
          friendClientId: guest.clientId,
          authorAccountId: world.administrator.accountId,
          now: today,
        }),
      );
      const pass = await world.prisma.subscription.findFirstOrThrow({
        where: { clientId: guest.clientId },
      });
      await world.prisma.subscription.update({
        where: { id: pass.id },
        data: { endsOn: new Date('2026-09-27T00:00:00.000Z') },
      });
      // Its one class is an extra one, spent on a class or a booking.
      await world.prisma.allowanceAdjustment.create({
        data: {
          subscriptionId: pass.id,
          clientId: guest.clientId,
          classes: -1,
          reason: 'CONSUMPTION',
          authorAccountId: world.administrator.accountId,
        },
      });
      await world.sell(guest.clientId, '2026-09-28', '2026-10-27');
      return { ...guest, pass };
    };

    it('does not move the plan once the pass is used', async () => {
      const { clientId } = await guestWithPlan('Pase usado');
      await world.close('2026-09-23', '2026-09-25');
      await expect(world.termsOf(clientId)).resolves.toEqual([
        '2026-09-21 → 2026-09-27',
        '2026-09-28 → 2026-10-27',
      ]);
    });

    it('still moves it while the class of the pass is to come', async () => {
      const { clientId, pass } = await guestWithPlan('Pase reservado');
      await world.book(pass, '2026-09-26');
      await world.close('2026-09-23', '2026-09-25');
      await expect(world.termsOf(clientId)).resolves.toEqual([
        '2026-09-21 → 2026-09-30',
        '2026-10-01 → 2026-10-30',
      ]);
    });
  });
});
