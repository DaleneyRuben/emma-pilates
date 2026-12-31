import { PrismaClient } from '../../src/generated/prisma/client';
import { createPrismaAdapter } from '../../src/database/prisma-adapter';
import { recomputeStudioFactsOfTheNight } from '../../src/studio/nightly-studio-facts';
import {
  DatabaseTestContext,
  startDatabaseTestContext,
} from './database-test-context';

// Owner, 2026-12-31 (V10-30): the month's figures are calculated once a night,
// shortly after 00:00 in Bolivia, whenever the worker started.
describe('the nightly studio facts', () => {
  let context: DatabaseTestContext;
  let prisma: PrismaClient;

  beforeAll(async () => {
    context = await startDatabaseTestContext();
    prisma = new PrismaClient({
      adapter: createPrismaAdapter(context.databaseUrl),
    });
    await prisma.$connect();
  });
  afterAll(async () => {
    await prisma?.$disconnect();
    await context?.stop();
  });

  const run = async (at: string) => {
    let runs = 0;
    await recomputeStudioFactsOfTheNight(prisma, {
      now: new Date(at),
      recompute: () => {
        runs += 1;
        return Promise.resolve({ sessions: 1, clientMonths: 2 });
      },
    });
    return runs;
  };

  it('runs once each Bolivia night, also after the worker restarts', async () => {
    // Sept 30, 15:00: the worker starts and tonight's run is missing.
    await expect(run('2026-09-30T19:00:00.000Z')).resolves.toBe(1);
    await expect(run('2026-09-30T19:15:00.000Z')).resolves.toBe(0);
    // 23:59 is still the same day; 00:01 of Oct 1 is the next night.
    await expect(run('2026-10-01T03:59:00.000Z')).resolves.toBe(0);
    await expect(run('2026-10-01T04:01:00.000Z')).resolves.toBe(1);
    // A restart at 09:00 finds the night done.
    await expect(run('2026-10-01T13:00:00.000Z')).resolves.toBe(0);
  });

  it('catches up when the worker was down at midnight', async () => {
    await expect(run('2026-10-02T11:00:00.000Z')).resolves.toBe(1);
    await expect(run('2026-10-02T11:15:00.000Z')).resolves.toBe(0);
  });

  it('tries again when the run failed', async () => {
    await expect(
      recomputeStudioFactsOfTheNight(prisma, {
        now: new Date('2026-10-03T04:01:00.000Z'),
        recompute: () => Promise.reject(new Error('no database')),
      }),
    ).rejects.toThrow('no database');
    await expect(run('2026-10-03T04:16:00.000Z')).resolves.toBe(1);
  });
});
