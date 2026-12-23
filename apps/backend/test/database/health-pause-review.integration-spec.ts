import { clientSubscriptionFreezeReads } from '../../src/booking/client/client-subscription-freeze-reads';
import { createFirst90DaysJob } from '../../src/booking/first-90-days/prisma-first-90-days';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import { createSubscriptionReminderJob } from '../../src/notifications/subscription-reminder-job';
import {
  at,
  dates,
  day,
  pauseCodeOf,
  startHealthPauseWorld,
  today,
  type HealthPauseWorld,
} from './health-pause-test-support';

describe('a health pause next to other pauses, plans and sales', () => {
  let world: HealthPauseWorld;

  beforeAll(async () => {
    world = await startHealthPauseWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });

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
  const datesOf = async (id: string) => {
    const plan = await world.prisma.subscription.findUniqueOrThrow({
      where: { id },
      select: { startsOn: true, endsOn: true },
    });
    return plan;
  };

  it('brings back a sale sent during a pause that is removed', async () => {
    const client = await world.newClient('Vendida en pausa');
    await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    const { id } = await world.grant(
      client.clientId,
      '2026-09-25',
      '2026-10-04',
    );
    const confirm = await world.sendTransfer(client);

    await world.pauses().end({ id, version: 1 }, world.administrator);

    await expect(confirm(today)).resolves.toBe('2026-10-01');
  });

  it('gives back the start of the next sale when the paused plan is voided', async () => {
    const client = await world.newClient('Anulada con venta');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    const confirm = await world.sendTransfer(client);
    await world.grant(client.clientId, '2026-09-20', '2026-12-20');

    await voidSale(plan.paymentId!, at('2026-09-22'));

    // Two paused days had gone by.
    await expect(confirm(at('2026-09-22'))).resolves.toBe('2026-10-03');
  });

  it('gives back the start of the next plan when the paused one is voided', async () => {
    const client = await world.newClient('Anulada con plan');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    const next = await world.sell(client.clientId, '2026-10-01', '2026-10-30');
    await world.grant(client.clientId, '2026-09-25', '2026-12-20');
    const booked = await world.book(next, '2026-12-28');

    await voidSale(plan.paymentId!, at('2026-09-22'));

    await expect(datesOf(next.id)).resolves.toEqual({
      startsOn: day('2026-10-01'),
      endsOn: day('2026-10-30'),
    });
    await expect(
      world.prisma.booking.findUniqueOrThrow({
        where: { id: booked.id },
        select: { state: true },
      }),
    ).resolves.toEqual({ state: 'CANCELLED' });
  });

  it('counts ninety days of hers for the contact list, not of the calendar', async () => {
    const client = await world.newClient('Pausa larga');
    await world.sell(client.clientId, '2026-09-01', '2026-11-29');
    await world.grant(client.clientId, '2026-09-10', '2026-11-28', {
      now: at('2026-09-10'),
    });
    await createFirst90DaysJob(
      world.prisma,
      () => at('2026-12-20'),
      recordNotification,
    ).execute();
    await expect(
      world.prisma.contactAlert.count({ where: { clientId: client.clientId } }),
    ).resolves.toBeGreaterThan(0);
  });

  it('shows the normal pause that runs before a health pause still to come', async () => {
    const client = await world.newClient('Dos pausas');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-11-29');
    await world.freeze(plan, 'APPROVED', '2026-09-19', '2026-09-28');
    await world.grant(client.clientId, '2026-10-10', '2026-10-20');
    const shown = (now: Date) =>
      clientSubscriptionFreezeReads(world.prisma, () => now).readFreeze(
        plan.id,
      );
    await expect(shown(today)).resolves.toMatchObject({
      state: 'approved',
      startsOn: '2026-09-19',
    });
    await expect(shown(at('2026-09-29'))).resolves.toMatchObject({
      startsOn: '2026-10-10',
    });
  });

  it('does not restore a normal pause inside another health pause', async () => {
    const client = await world.newClient('Restaurar');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-11-29');
    const normal = await world.freeze(
      plan,
      'APPROVED',
      '2026-10-07',
      '2026-10-13',
    );
    const { id } = await world.grant(
      client.clientId,
      '2026-10-05',
      '2026-10-20',
    );
    await world
      .pauses()
      .change(
        { id, version: 1, ...dates('2026-10-05', '2026-10-06') },
        world.administrator,
      );
    await world.grant(client.clientId, '2026-10-08', '2026-10-20');

    await world.pauses().end({ id, version: 2 }, world.administrator);

    await expect(
      world.prisma.freeze.findUniqueOrThrow({
        where: { id: normal.id },
        select: { state: true },
      }),
    ).resolves.toEqual({ state: 'WITHDRAWN' });
  });

  it('refuses to leave another pause outside its plan', async () => {
    const client = await world.newClient('Pausa afuera');
    await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    await world.sell(client.clientId, '2026-10-01', '2026-10-30');
    const first = await world.grant(
      client.clientId,
      '2026-09-20',
      '2026-10-19',
    );
    const second = await world.grant(
      client.clientId,
      '2026-10-25',
      '2026-11-03',
    );
    const before = await world.plansOf(client.clientId);
    const end = () =>
      pauseCodeOf(
        world.pauses().end({ id: first.id, version: 1 }, world.administrator),
      );

    await expect(end()).resolves.toBe('health_pause_other_outside_plan');
    await expect(world.plansOf(client.clientId)).resolves.toEqual(before);

    await world
      .pauses()
      .end({ id: second.id, version: 1 }, world.administrator);
    await expect(end()).resolves.toBe('resolved');
  });

  it('ends a pause on the day she came back to class', async () => {
    const client = await world.newClient('Vino hoy');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-10-10');
    const { id } = await world.grant(
      client.clientId,
      '2026-09-15',
      '2026-09-30',
    );
    await world.book(plan, '2026-09-21', { attendance: 'ATTENDED' });
    await expect(
      pauseCodeOf(world.pauses().end({ id, version: 1 }, world.administrator)),
    ).resolves.toBe('resolved');
  });

  it('reminds her again of a next plan that the pause moved', async () => {
    const client = await world.newClient('Siguiente movido');
    await world.sell(client.clientId, '2026-08-01', '2026-08-30');
    await world.sell(client.clientId, '2026-08-31', '2026-09-23');
    const remind = (now: Date) =>
      createSubscriptionReminderJob(
        world.prisma,
        () => now,
        recordNotification,
      ).execute();
    const reminders = () =>
      world.prisma.notification.count({
        where: { accountId: client.accountId, type: 'subscription_expiring' },
      });
    await remind(today);
    await expect(reminders()).resolves.toBe(1);
    // Forty days: the plan that ended on September 23 ends on November 2.
    await world.grant(client.clientId, '2026-08-20', '2026-09-28');
    await remind(at('2026-10-31'));
    await expect(reminders()).resolves.toBe(2);
  });

  it('takes the days of a normal pause off the plan that had them', async () => {
    const client = await world.newClient('Congelada en el siguiente');
    await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    const next = await world.sell(client.clientId, '2026-10-01', '2027-01-05');
    await world.sell(client.clientId, '2027-01-06', '2027-02-04');
    const normal = await world.freeze(
      next,
      'APPROVED',
      '2026-10-05',
      '2026-10-11',
    );
    const before = await world.plansOf(client.clientId);

    const { id } = await world.grant(
      client.clientId,
      '2026-09-25',
      '2026-10-10',
    );
    const granted = await world.plansOf(client.clientId);
    expect(granted).toEqual([
      expect.stringMatching(/^2026-09-01 → 2026-10-16/),
      expect.stringMatching(/^2026-10-17 → 2027-01-14/),
      expect.stringMatching(/^2027-01-15 → 2027-02-13/),
    ]);

    await world
      .pauses()
      .change(
        { id, version: 1, ...dates('2026-09-25', '2026-10-12') },
        world.administrator,
      );
    await expect(world.plansOf(client.clientId)).resolves.toEqual([
      expect.stringMatching(/^2026-09-01 → 2026-10-18/),
      expect.stringMatching(/^2026-10-19 → 2027-01-16/),
      expect.stringMatching(/^2027-01-17 → 2027-02-15/),
    ]);

    await world.pauses().end({ id, version: 2 }, world.administrator);
    await expect(world.plansOf(client.clientId)).resolves.toEqual(before);
    await expect(
      world.prisma.freeze.findUniqueOrThrow({
        where: { id: normal.id },
        select: { state: true, startsOn: true, endsOn: true },
      }),
    ).resolves.toEqual({
      state: 'APPROVED',
      startsOn: day('2026-10-05'),
      endsOn: day('2026-10-11'),
    });
  });

  it('gives a sale made before the pause its own start back', async () => {
    const client = await world.newClient('Renovación en revisión');
    const plan = await world.sell(
      client.clientId,
      '2026-09-01',
      '2026-09-30',
      0,
    );
    await world.book(plan, '2026-09-21', { attendance: 'NO_SHOW' });
    const earlier = new Date(today.getTime() - 60_000);
    const confirm = await world.sendTransfer(client, earlier);
    const sold = await world.prisma.payment.findFirstOrThrow({
      where: { clientId: client.clientId, state: 'PENDING' },
      select: { startsOn: true },
    });
    const { id } = await world.grant(
      client.clientId,
      '2026-09-21',
      '2026-09-30',
    );

    await world.pauses().end({ id, version: 1 }, world.administrator);

    await expect(confirm(today)).resolves.toBe(
      sold.startsOn.toISOString().slice(0, 10),
    );
  });

  it('refuses a void that would leave another pause outside its plan', async () => {
    const client = await world.newClient('Anulada con otra pausa');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    await world.sell(client.clientId, '2026-10-01', '2026-10-30');
    await world.grant(client.clientId, '2026-09-21', '2026-10-20');
    const other = await world.grant(
      client.clientId,
      '2026-11-20',
      '2026-11-29',
    );
    const before = await world.plansOf(client.clientId);
    const now = at('2026-09-22');

    await expect(voidSale(plan.paymentId!, now)).rejects.toMatchObject({
      code: 'health_pause_other_outside_plan',
      status: 409,
    });
    await expect(world.plansOf(client.clientId)).resolves.toEqual(before);

    await world
      .pauses(now)
      .end({ id: other.id, version: 1 }, world.administrator);
    await expect(voidSale(plan.paymentId!, now)).resolves.toMatchObject({
      state: 'voided',
    });
  });

  it('forgets a pause that ended with a plan she renewed early', async () => {
    const client = await world.newClient('Renovó al volver');
    const first = await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    await world.grant(client.clientId, '2026-09-10', '2026-09-12', {
      now: at('2026-09-10'),
    });
    // Her renewal on September 13 cut the plan to the day before.
    await world.prisma.subscription.update({
      where: { id: first.id },
      data: { endsOn: day('2026-09-12') },
    });
    await world.sell(client.clientId, '2026-09-13', '2026-10-12');

    await expect(
      pauseCodeOf(world.grant(client.clientId, '2026-09-25', '2026-09-30')),
    ).resolves.toBe('resolved');
  });
});
