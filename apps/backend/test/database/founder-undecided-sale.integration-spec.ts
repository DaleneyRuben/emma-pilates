import { randomUUID } from 'node:crypto';
import { createFounderMembershipJob } from '../../src/booking/payments/founder-membership-job';
import { at, day, startHealthPauseWorld } from './health-pause-test-support';
import { plan as eightClasses } from './payment-lifecycle-test-support';

// Audit findings 4-27 and 4-28. Her plan ended on 25 November, so 3 December
// is the last start that keeps the 15 %. Booking ADR-0013 judges a transfer
// on the day it was bought, and ADR-0008 writes the loss when it is confirmed.
describe('the morning pass over a sale nobody decided yet', () => {
  let world: Awaited<ReturnType<typeof startHealthPauseWorld>>;
  let number = 500;

  beforeAll(async () => {
    world = await startHealthPauseWorld();
    await world.setFounderPlaces(1000);
  });
  afterAll(() => world?.stop());

  const founder = async (name: string) => {
    const client = await world.newClient(name);
    await world.sell(client.clientId, '2026-10-27', '2026-11-25');
    number += 1;
    await world.prisma.founderMembership.create({
      data: {
        clientId: client.clientId,
        number,
        status: 'ACTIVE',
        since: day('2026-10-27'),
      },
    });
    return client;
  };
  type Client = Awaited<ReturnType<typeof founder>>;

  const morningOf = (date: string) =>
    createFounderMembershipJob(
      world.prisma,
      () => new Date(`${date}T13:05:00.000Z`),
    ).execute();
  const placeOf = async ({ clientId }: Client) =>
    (
      await world.prisma.founderMembership.findFirstOrThrow({
        where: { clientId, deletedAt: null },
      })
    ).status;
  const buy = (client: Client, startsOn: string, when: Date) =>
    world
      .commands(when)
      .createPurchaseIntent(
        { planId: eightClasses.id, startsOn },
        client,
        randomUUID(),
      );
  const send = async (client: Client, purchaseIntentId: string, when: Date) => {
    const receipt = await world.readyReceipt(client.accountId);
    const buyer = world.commands(when);
    await buyer.attachReceipt(
      { purchaseIntentId, imageAssetId: receipt.id },
      client,
      randomUUID(),
    );
    return buyer.submitTransfer({ purchaseIntentId }, client, randomUUID());
  };

  it('keeps the place of who bought on the last day and pays the next', async () => {
    const client = await founder('Último día');
    const intent = await buy(
      client,
      '2026-12-03',
      new Date('2026-12-03T23:00:00.000Z'),
    );
    await morningOf('2026-12-04');
    expect(await placeOf(client)).toBe('ACTIVE');

    const payment = await send(
      client,
      intent.id,
      new Date('2026-12-04T14:00:00.000Z'),
    );
    await world
      .commands(new Date('2026-12-04T15:00:00.000Z'))
      .confirmTransfer({ paymentId: payment.id }, world.administrator);
    await morningOf('2026-12-05');
    expect(await placeOf(client)).toBe('ACTIVE');
  });

  it('takes the place once that purchase expired with nothing paid', async () => {
    const client = await founder('Vencida');
    await buy(client, '2026-12-03', new Date('2026-12-03T23:00:00.000Z'));
    await morningOf('2026-12-05');
    expect(await placeOf(client)).toBe('LOST');
  });

  it('waits for the decision on a late start while she is still in time', async () => {
    const client = await founder('Con espera');
    const intent = await buy(client, '2026-12-06', at('2026-11-27'));
    const payment = await send(client, intent.id, at('2026-11-27'));
    await morningOf('2026-11-28');
    expect(await placeOf(client)).toBe('ACTIVE');

    await world
      .commands(new Date('2026-11-28T15:00:00.000Z'))
      .rejectTransfer(
        { paymentId: payment.id, reason: 'Ilegible' },
        world.administrator,
      );
    const again = await buy(
      client,
      '2026-11-29',
      new Date('2026-11-28T16:00:00.000Z'),
    );
    expect(again.amountDueCentavos).toBeLessThan(intent.amountDueCentavos);
  });

  it('takes the place when the late start is confirmed, or time runs out', async () => {
    const confirmed = await founder('Confirmada');
    const intent = await buy(confirmed, '2026-12-06', at('2026-11-27'));
    const payment = await send(confirmed, intent.id, at('2026-11-27'));
    await world
      .commands(at('2026-11-28'))
      .confirmTransfer({ paymentId: payment.id }, world.administrator);
    expect(await placeOf(confirmed)).toBe('LOST');

    const waiting = await founder('Sin respuesta');
    const late = await buy(waiting, '2026-12-06', at('2026-11-27'));
    await send(waiting, late.id, at('2026-11-27'));
    await morningOf('2026-12-04');
    expect(await placeOf(waiting)).toBe('LOST');
  });
});
