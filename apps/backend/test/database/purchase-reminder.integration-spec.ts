import { randomUUID } from 'node:crypto';
import { createPurchaseReminderJob } from '../../src/booking/payments/unfinished-purchases/purchase-reminder-job';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import {
  addCivilDays,
  boliviaDate,
  boliviaInstant,
} from '../../src/time/bolivia-time';
import { hour, plan } from './payment-lifecycle-test-support';
import {
  day,
  startUnfinishedPurchaseWorld,
  type UnfinishedPurchaseWorld,
} from './unfinished-purchases-test-support';

// Owner, 2026-12-23: one reminder, four hours before the purchase expires.
describe('The reminder of an unfinished purchase (PostgreSQL)', () => {
  let studio: UnfinishedPurchaseWorld;

  beforeAll(async () => {
    studio = await startUnfinishedPurchaseWorld();
  });
  beforeEach(() => studio.nextSpec());
  afterAll(async () => {
    await studio?.stop();
  });

  /** She chose at 18:20, so it ends at 18:20 the next day. */
  const chosenAt = () =>
    boliviaInstant(boliviaDate(studio.later(day)), 18 * 60 + 20);
  const after = (milliseconds: number) =>
    new Date(chosenAt().getTime() + milliseconds);
  const sweep = (at: Date) =>
    createPurchaseReminderJob(
      studio.prisma,
      () => at,
      recordNotification,
    ).execute();
  const noticesOf = (accountId: string) =>
    studio.prisma.notification.findMany({
      where: { accountId, type: 'purchase_unfinished' },
      select: { message: true, createdAt: true },
    });

  it('reaches her once, four hours before', async () => {
    const { client } = await studio.begin('Una vez', chosenAt());

    await expect(sweep(after(20 * hour - 1_000))).resolves.toEqual({ sent: 0 });
    await expect(sweep(after(20 * hour))).resolves.toEqual({ sent: 1 });
    await expect(sweep(after(20 * hour + 300_000))).resolves.toEqual({
      sent: 0,
    });
    await expect(noticesOf(client.accountId)).resolves.toEqual([
      {
        message: 'Si ya pagaste, envía tu comprobante antes de las 18:20.',
        createdAt: after(20 * hour),
      },
    ]);
  });

  it('is one, even when two sweeps meet', async () => {
    const { client } = await studio.begin('Dos a la vez', chosenAt());
    await Promise.all([sweep(after(20 * hour)), sweep(after(20 * hour))]);

    await expect(noticesOf(client.accountId)).resolves.toHaveLength(1);
  });

  it('leaves alone who sent it, was written to, closed it or ran out of time', async () => {
    const sent = await studio.begin('Ya envió', chosenAt());
    await studio.upload(sent, after(hour));
    await studio.send(sent, after(hour));
    const written = await studio.begin('Ya le escribieron', chosenAt());
    await studio
      .purchases(after(hour))
      .markContacted(written.purchaseIntentId, studio.administrator);
    const closed = await studio.begin('La cerró', chosenAt());
    await studio
      .purchases(after(hour))
      .closeOwn(closed.purchaseIntentId, closed.client);

    await expect(sweep(after(20 * hour))).resolves.toEqual({ sent: 0 });
    await studio.begin('Se venció', chosenAt());
    await expect(sweep(after(day))).resolves.toEqual({ sent: 0 });
  });

  it('waits for the day when the worker was down that evening', async () => {
    // Chosen at 10:00: due at 20:00 the evening before, missed until 23:00.
    const tenAt = boliviaInstant(boliviaDate(studio.later(day)), 10 * 60);
    const at = (milliseconds: number) =>
      new Date(tenAt.getTime() + milliseconds);
    const { client } = await studio.begin('De noche', tenAt);

    await expect(sweep(at(13 * hour))).resolves.toEqual({ sent: 0 });
    await expect(sweep(at(23 * hour))).resolves.toEqual({ sent: 1 });
    await expect(noticesOf(client.accountId)).resolves.toMatchObject([
      { message: 'Si ya pagaste, envía tu comprobante antes de las 10:00.' },
    ]);
  });

  it('follows the new purchase of who changes her plan', async () => {
    const first = await studio.begin('Cambia de plan', chosenAt());
    await studio
      .purchases(after(21 * hour))
      .closeOwn(first.purchaseIntentId, first.client);
    await studio.world
      .commands(after(21 * hour))
      .createPurchaseIntent({ planId: plan.id }, first.client, randomUUID());

    await expect(sweep(after(21 * hour + 300_000))).resolves.toEqual({
      sent: 0,
    });
    // It ends at 15:20 of the second day.
    await expect(sweep(after(41 * hour))).resolves.toEqual({ sent: 1 });
  });

  // Audit finding 4-31 (owner, 2026-12-24): nobody writes to her meanwhile.
  it('does not reach her during a health pause, only before or after it', async () => {
    const today = boliviaDate(after(20 * hour));
    const pausedClient = async (name: string, startsIn: number) => {
      const { client } = await studio.begin(name, chosenAt());
      const subscription = await studio.prisma.subscription.findFirstOrThrow({
        select: { id: true },
      });
      await studio.prisma.healthPause.create({
        data: {
          clientId: client.clientId,
          subscriptionId: subscription.id,
          startsOn: addCivilDays(today, startsIn),
          endsOn: addCivilDays(today, startsIn + 4),
          requestKey: randomUUID(),
          grantedByAccountId: studio.administrator.accountId,
        },
      });
      return client;
    };
    const during = await Promise.all([
      pausedClient('Empieza hoy', 0),
      pausedClient('Termina hoy', -4),
    ]);
    const outside = await Promise.all([
      pausedClient('Empieza mañana', 1),
      pausedClient('Terminó ayer', -5),
    ]);

    await expect(sweep(after(20 * hour))).resolves.toEqual({ sent: 2 });
    for (const { accountId } of during)
      await expect(noticesOf(accountId)).resolves.toEqual([]);
    for (const { accountId } of outside)
      await expect(noticesOf(accountId)).resolves.toHaveLength(1);
  });
});
