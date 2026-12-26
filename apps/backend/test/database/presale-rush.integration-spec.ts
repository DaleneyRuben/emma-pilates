import { randomUUID } from 'node:crypto';
import { PrismaClient } from '../../src/generated/prisma/client';
import { PrismaBookingCommands } from '../../src/booking/commands/prisma-booking-commands';
import { createPrismaPaymentCommands } from '../../src/booking/payments/prisma-payment-commands';
import { createPrismaAdapter } from '../../src/database/prisma-adapter';
import { prismaTransactionOptions } from '../../src/database/prisma-transaction-options';
import { startSlowDatabase } from '../load/slow-database';
import {
  bookingClock,
  createClientWithSubscription,
  createFixture,
} from './booking-command-test-support';
import {
  codeOf,
  now,
  type PaymentWorld,
  plan,
  startPaymentWorld,
} from './payment-lifecycle-test-support';

const founderPlaces = 6;
const buyerCount = 16;

const resolvedTimes = (count: number): string[] =>
  Array.from({ length: count }, () => 'resolved');

// The presale opens to everybody at once, on a database a round trip away and
// with the API's four connections: nobody's purchase may fail for that.
describe('the presale rush', () => {
  let world: PaymentWorld;
  let slow: Awaited<ReturnType<typeof startSlowDatabase>>;
  let prisma: PrismaClient;
  let commands: ReturnType<typeof createPrismaPaymentCommands>;

  beforeAll(async () => {
    world = await startPaymentWorld();
    slow = await startSlowDatabase(world.databaseUrl, 10);
    prisma = new PrismaClient({
      adapter: createPrismaAdapter(slow.databaseUrl, 4),
      transactionOptions: prismaTransactionOptions,
    });
    commands = createPrismaPaymentCommands(prisma, { now: () => now });
    await world.setFounderPlaces(founderPlaces);
  });

  afterAll(async () => {
    await prisma?.$disconnect();
    await slow?.stop();
    await world?.stop();
  });

  const buyers = (label: string, count: number) =>
    Promise.all(
      Array.from({ length: count }, (_, n) => world.newClient(`${label} ${n}`)),
    );

  const buy = (
    client: Awaited<ReturnType<PaymentWorld['newClient']>>,
    key: string = randomUUID(),
  ) => commands.createPurchaseIntent({ planId: plan.id }, client, key);

  const withReceipt = async (
    client: Awaited<ReturnType<PaymentWorld['newClient']>>,
  ) => {
    const intent = await world
      .commands()
      .createPurchaseIntent({ planId: plan.id }, client, randomUUID());
    const receipt = await world.readyReceipt(client.accountId);
    return { client, purchaseIntentId: intent.id, imageAssetId: receipt.id };
  };

  it('sells to every Client who buys at once and never past the founder places', async () => {
    const clients = await buyers('Compra', buyerCount);

    const results = await Promise.all(clients.map((c) => codeOf(buy(c))));

    expect(results).toEqual(resolvedTimes(buyerCount));
    const places = await world.prisma.founderMembership.findMany({
      where: { deletedAt: null },
      orderBy: { number: 'asc' },
      select: { number: true },
    });
    expect(places.map(({ number }) => number)).toEqual([1, 2, 3, 4, 5, 6]);
    await expect(
      world.prisma.purchaseIntent.count({
        where: { state: 'OPEN', discountReason: 'founder' },
      }),
    ).resolves.toBe(founderPlaces);
  });

  it('answers a purchase repeated while the first still runs with that one', async () => {
    const [client] = await buyers('Repite', 1);
    const key = randomUUID();

    const [first, second] = await Promise.all([
      buy(client, key),
      buy(client, key),
    ]);

    expect(second.id).toBe(first.id);
    await expect(
      world.prisma.purchaseIntent.count({
        where: { clientId: client.clientId },
      }),
    ).resolves.toBe(1);
  });

  it('takes every receipt sent at once and every one two Administrators confirm', async () => {
    const sales: Awaited<ReturnType<typeof withReceipt>>[] = [];
    for (const client of await buyers('Comprobante', 12)) {
      sales.push(await withReceipt(client));
    }
    const payments: string[] = [];

    const sent = await Promise.all(
      sales.map(({ client, purchaseIntentId, imageAssetId }) =>
        codeOf(
          (async () => {
            await commands.attachReceipt(
              { purchaseIntentId, imageAssetId },
              client,
              randomUUID(),
            );
            const payment = await commands.submitTransfer(
              { purchaseIntentId },
              client,
              randomUUID(),
            );
            payments.push(payment.id);
          })(),
        ),
      ),
    );
    expect(sent).toEqual(resolvedTimes(12));

    const administrator = await world.staffPrincipal(
      'paola.mendoza@example.com',
    );
    const confirmed = await Promise.all(
      payments.map((paymentId) =>
        codeOf(commands.confirmTransfer({ paymentId }, administrator)),
      ),
    );
    expect(confirmed).toEqual(resolvedTimes(12));
    await expect(
      world.prisma.subscription.count({
        where: { paymentId: { in: payments } },
      }),
    ).resolves.toBe(12);
  });

  it('confirms one receipt once when two Administrators tap at the same time', async () => {
    const [client] = await buyers('Dos a la vez', 1);
    const sale = await withReceipt(client);
    await world.commands().attachReceipt(sale, client, randomUUID());
    const payment = await world
      .commands()
      .submitTransfer(
        { purchaseIntentId: sale.purchaseIntentId },
        client,
        randomUUID(),
      );
    const administrator = await world.staffPrincipal(
      'paola.mendoza@example.com',
    );

    const results = await Promise.all(
      [1, 2].map(() =>
        codeOf(
          commands.confirmTransfer({ paymentId: payment.id }, administrator),
        ),
      ),
    );

    expect(results).toEqual(resolvedTimes(2));
    await expect(
      world.prisma.subscription.count({ where: { paymentId: payment.id } }),
    ).resolves.toBe(1);
  });

  it('puts every Client who joins a Waitlist at once on it', async () => {
    const fixture = await createFixture(world.prisma, {
      capacity: 1,
      now: bookingClock,
    });
    const clock = () => bookingClock;
    const as = (client: { accountId: string; clientId: string }) => ({
      accountId: client.accountId,
      authenticationSessionId: randomUUID(),
      identity: { kind: 'client' as const, clientId: client.clientId },
    });
    await new PrismaBookingCommands(world.prisma, clock).create(
      { sessionId: fixture.sessionId },
      as(fixture),
    );
    const waiting = await Promise.all(
      Array.from({ length: 12 }, () =>
        createClientWithSubscription(world.prisma),
      ),
    );
    const bookings = new PrismaBookingCommands(prisma, clock);

    const results = await Promise.all(
      waiting.map((client) =>
        codeOf(
          bookings.joinWaitlistIdempotent(
            { sessionId: fixture.sessionId },
            as(client),
            randomUUID(),
          ),
        ),
      ),
    );

    expect(results).toEqual(resolvedTimes(12));
    await expect(
      world.prisma.waitlistEntry.count({
        where: { sessionId: fixture.sessionId, closedAt: null },
      }),
    ).resolves.toBe(12);
  });
});
