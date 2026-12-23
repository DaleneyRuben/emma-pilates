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

// Not a test of the suite: run it by hand to measure the presale's rush, one
// part per terminal to have both in under a minute.
//   pnpm --filter @pilates/backend measure:presale -t purchases
//   pnpm --filter @pilates/backend measure:presale -t receipts
const buyers = Number(process.env.RUSH_BUYERS ?? 40);
const receipts = Number(process.env.RUSH_RECEIPTS ?? 20);
const perWave = Number(process.env.RUSH_PER_WAVE ?? 5);
const waveMilliseconds = Number(process.env.RUSH_WAVE_MS ?? 2_000);
const roundTrip = Number(process.env.RUSH_ROUND_TRIP_MS ?? 40);
// DATABASE_POOL_MAX is 4 in production and pg-boss keeps one (connectionBudget).
const connections = Number(process.env.RUSH_CONNECTIONS ?? 3);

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

  const slowCommands = () =>
    createPrismaPaymentCommands(prisma, { now: () => now });

  const newBuyers = (count: number) =>
    Promise.all(
      Array.from({ length: count }, (_, n) => world.newClient(`Compra ${n}`)),
    );

  it('measures purchases', async () => {
    const commands = slowCommands();

    report(
      'purchase',
      await inWaves(await newBuyers(buyers), (client) =>
        commands.createPurchaseIntent(
          { planId: plan.id },
          client,
          randomUUID(),
        ),
      ),
    );
    const places = await world.prisma.founderMembership.count({
      where: { deletedAt: null, status: { in: ['ACTIVE', 'RESERVED'] } },
    });
    process.stdout.write(`founder places taken: ${places}\n`);
  }, 600_000);

  it('measures receipts and confirmations', async () => {
    const commands = slowCommands();
    const bought = await newBuyers(receipts);
    const intents = new Map<string, string>();
    for (const client of bought) {
      const intent = await world
        .commands()
        .createPurchaseIntent({ planId: plan.id }, client, randomUUID());
      intents.set(client.clientId, intent.id);
    }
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
