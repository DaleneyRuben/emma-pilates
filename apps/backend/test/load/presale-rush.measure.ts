import { randomUUID } from 'node:crypto';
import { PrismaClient } from '../../src/generated/prisma/client';
import { createPrismaPaymentCommands } from '../../src/booking/payments/prisma-payment-commands';
import { createPrismaAdapter } from '../../src/database/prisma-adapter';
import { prismaTransactionOptions } from '../../src/database/prisma-transaction-options';
import {
  codeOf,
  now,
  type PaymentWorld,
  plan,
  startPaymentWorld,
} from '../database/payment-lifecycle-test-support';
import { startSlowDatabase } from './slow-database';

// Not a test of the suite: run it by hand to measure the presale's rush.
//   pnpm --filter @pilates/backend measure:presale
const buyers = Number(process.env.RUSH_BUYERS ?? 40);
const perWave = Number(process.env.RUSH_PER_WAVE ?? 5);
const waveMilliseconds = Number(process.env.RUSH_WAVE_MS ?? 2_000);
const roundTrip = Number(process.env.RUSH_ROUND_TRIP_MS ?? 40);
const connections = Number(process.env.RUSH_CONNECTIONS ?? 4);

type Outcome = { milliseconds: number; result: string };

const wait = (milliseconds: number) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

const timed = async (work: () => Promise<unknown>): Promise<Outcome> => {
  const startedAt = performance.now();
  const result = await codeOf(work());
  return { milliseconds: performance.now() - startedAt, result };
};

const inWaves = <Item>(
  items: Item[],
  work: (item: Item) => Promise<unknown>,
): Promise<Outcome[]> =>
  Promise.all(
    items.map(async (item, index) => {
      await wait(Math.floor(index / perWave) * waveMilliseconds);
      return timed(() => work(item));
    }),
  );

const report = (label: string, outcomes: Outcome[]) => {
  const sorted = outcomes.map((o) => o.milliseconds).sort((a, b) => a - b);
  const at = (share: number) =>
    (sorted[Math.ceil(sorted.length * share) - 1] / 1_000).toFixed(1);
  const failures = outcomes.filter((o) => o.result !== 'resolved');
  process.stdout.write(
    `${label}: ${outcomes.length} calls, ${failures.length} failed, ` +
      `median ${at(0.5)} s, p95 ${at(0.95)} s, slowest ${at(1)} s\n` +
      failures
        .slice(0, 3)
        .map((f) => `    ${f.result.replace(/\s+/g, ' ').slice(0, 200)}\n`)
        .join(''),
  );
};

describe('the presale rush', () => {
  let world: PaymentWorld;
  let prisma: PrismaClient;
  let slow: Awaited<ReturnType<typeof startSlowDatabase>>;

  beforeAll(async () => {
    world = await startPaymentWorld();
    slow = await startSlowDatabase(world.databaseUrl, roundTrip);
    prisma = new PrismaClient({
      adapter: createPrismaAdapter(slow.databaseUrl, connections),
      transactionOptions: prismaTransactionOptions,
    });
  });

  afterAll(async () => {
    await prisma?.$disconnect();
    await slow?.stop();
    await world?.stop();
  });

  it('measures purchases, receipts and confirmations', async () => {
    const commands = createPrismaPaymentCommands(prisma, { now: () => now });
    const clients = await Promise.all(
      Array.from({ length: buyers }, (_, n) => world.newClient(`Compra ${n}`)),
    );
    const intents = new Map<string, string>();

    report(
      'purchase',
      await inWaves(clients, async (client) => {
        const intent = await commands.createPurchaseIntent(
          { planId: plan.id },
          client,
          randomUUID(),
        );
        intents.set(client.clientId, intent.id);
      }),
    );
    const places = await world.prisma.founderMembership.count({
      where: { deletedAt: null, status: { in: ['ACTIVE', 'RESERVED'] } },
    });
    process.stdout.write(`founder places taken: ${places}\n`);

    const bought = clients.filter((c) => intents.has(c.clientId)).slice(0, 20);
    const payments: string[] = [];
    report(
      'receipts sent at once',
      await Promise.all(
        bought.map((client) =>
          timed(async () => {
            const purchaseIntentId = intents.get(client.clientId)!;
            const receipt = await world.readyReceipt(client.accountId);
            await commands.attachReceipt(
              { purchaseIntentId, imageAssetId: receipt.id },
              client,
              randomUUID(),
            );
            const payment = await commands.submitTransfer(
              { purchaseIntentId },
              client,
              randomUUID(),
            );
            payments.push(payment.id);
          }),
        ),
      ),
    );

    const administrators = [
      await world.staffPrincipal('paola.mendoza@example.com'),
      await world.staffPrincipal('paola.mendoza@example.com'),
    ];
    const confirmations = await Promise.all(
      administrators.map(async (administrator, desk) => {
        const outcomes: Outcome[] = [];
        for (const paymentId of payments.filter((_, n) => n % 2 === desk)) {
          outcomes.push(
            await timed(() =>
              commands.confirmTransfer({ paymentId }, administrator),
            ),
          );
        }
        return outcomes;
      }),
    );
    report('two administrators confirming', confirmations.flat());
  }, 600_000);
});
