import { randomUUID } from 'node:crypto';
import {
  at,
  startHealthPauseWorld,
  today,
  type HealthPauseWorld,
} from './health-pause-test-support';
import { plan as eightClasses } from './payment-lifecycle-test-support';

describe('a health pause and a plan still to confirm', () => {
  let world: HealthPauseWorld;

  beforeAll(async () => {
    world = await startHealthPauseWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });

  type Buyer = Awaited<ReturnType<HealthPauseWorld['newClient']>>;
  const openIntent = (client: Buyer, now: Date) =>
    world
      .commands(now)
      .createPurchaseIntent({ planId: eightClasses.id }, client, randomUUID());
  const submit = async (client: Buyer, purchaseIntentId: string, now: Date) => {
    const receipt = await world.readyReceipt(client.accountId);
    await world
      .commands(now)
      .attachReceipt(
        { purchaseIntentId, imageAssetId: receipt.id },
        client,
        randomUUID(),
      );
    return world
      .commands(now)
      .submitTransfer({ purchaseIntentId }, client, randomUUID());
  };
  const confirm = (paymentId: string, now: Date) =>
    world.commands(now).confirmTransfer({ paymentId }, world.administrator);

  it('starts on its new date when the transfer is confirmed', async () => {
    const client = await world.newClient('Transferencia');
    await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    const intent = await openIntent(client, today);
    const payment = await submit(client, intent.id, today);

    const { id } = await world.grant(
      client.clientId,
      '2026-09-21',
      '2026-09-30',
    );
    await confirm(payment.id, today);

    await expect(world.plansOf(client.clientId)).resolves.toEqual([
      '2026-09-01 → 2026-10-10, 5, ACTIVE',
      expect.stringMatching(/^2026-10-11 → /),
    ]);
    // Confirmed in between, it still follows the pause back.
    await world
      .pauses(at('2026-09-26'))
      .end({ id, version: 1 }, world.administrator);
    await expect(world.plansOf(client.clientId)).resolves.toEqual([
      '2026-09-01 → 2026-10-05, 5, ACTIVE',
      expect.stringMatching(/^2026-10-06 → /),
    ]);
  });

  it('follows a purchase that had no receipt yet', async () => {
    const client = await world.newClient('Sin comprobante');
    await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    const intent = await openIntent(client, today);

    await world.grant(client.clientId, '2026-09-21', '2026-09-30');
    const payment = await submit(client, intent.id, today);
    await confirm(payment.id, today);

    expect((await world.plansOf(client.clientId))[1]).toMatch(/^2026-10-11 → /);
  });

  it('brings back one bought during the pause when it ends early', async () => {
    const client = await world.newClient('Compra en pausa');
    await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    const { id } = await world.grant(
      client.clientId,
      '2026-09-21',
      '2026-09-30',
    );
    const intent = await openIntent(client, today);
    const payment = await submit(client, intent.id, today);

    const pauses = world.pauses(at('2026-09-24'));
    await pauses.change(
      {
        id,
        version: 1,
        startsOn: new Date('2026-09-21T00:00:00.000Z'),
        endsOn: new Date('2026-10-02T00:00:00.000Z'),
      },
      world.administrator,
    );
    await pauses.end({ id, version: 2 }, world.administrator);
    await confirm(payment.id, at('2026-09-24'));

    // Three days paused.
    await expect(world.plansOf(client.clientId)).resolves.toEqual([
      '2026-09-01 → 2026-10-03, 5, ACTIVE',
      expect.stringMatching(/^2026-10-04 → /),
    ]);
  });
});
