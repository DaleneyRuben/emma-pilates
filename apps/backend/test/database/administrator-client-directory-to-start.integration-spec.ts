import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../src/generated/prisma/client';
import { createPrismaAdministratorClients } from '../../src/booking/clients/prisma-administrator-clients';
import type { ClientDirectoryFilter } from '../../src/booking/clients/administrator-clients';
import {
  DatabaseTestContext,
  startDatabaseTestContext,
} from './database-test-context';

const today = new Date('2026-09-21T00:00:00.000Z');
const now = new Date('2026-09-21T15:00:00.000Z');

// Presale: a paid Plan that starts on opening day is not an expired one.
describe('Administrator Client directory with a Plan yet to start (PostgreSQL)', () => {
  let context: DatabaseTestContext;
  let prisma: PrismaClient;

  beforeAll(async () => {
    context = await startDatabaseTestContext();
    prisma = new PrismaClient({ adapter: new PrismaPg(context.pool) });
    const plan = await prisma.plan.create({
      data: {
        name: 'Paquete de 8 clases',
        durationDays: 30,
        classAllowance: 8,
        priceCentavos: 59_000,
        displayOrder: 1,
      },
    });
    const client = async (
      name: string,
      terms: { from: string; to: string; endedByVoid?: boolean }[],
    ) => {
      const id = randomUUID();
      await prisma.client.create({
        data: {
          id,
          name,
          referralCode: `REF-${id.slice(0, 8)}`,
          account: {
            create: {
              email: `${id}@example.com`,
              activatedAt: new Date('2026-01-01T12:00:00.000Z'),
            },
          },
        },
      });
      for (const { from, to, endedByVoid = false } of terms) {
        await prisma.subscription.create({
          data: {
            clientId: id,
            planId: plan.id,
            planNameSnapshot: plan.name,
            durationDaysSnapshot: 30,
            originalClassAllowance: 8,
            remainingClassAllowance: 8,
            startsOn: new Date(from),
            endsOn: new Date(to),
            activatedAt: now,
            endedByVoid,
          },
        });
      }
    };
    await client('Con plan', [{ from: '2026-09-10', to: '2026-10-09' }]);
    await client('Entre planes', [
      { from: '2026-08-01', to: '2026-08-30' },
      { from: '2026-10-01', to: '2026-10-30' },
    ]);
    await client('Preventa', [{ from: '2026-10-05', to: '2026-11-03' }]);
    await client('Vencida', [{ from: '2026-08-01', to: '2026-08-30' }]);
    await client('Anulada', [
      { from: '2026-10-05', to: '2026-11-03', endedByVoid: true },
    ]);
  });

  afterAll(async () => {
    await prisma?.$disconnect();
    await context?.stop();
  });

  const list = (filter?: ClientDirectoryFilter) =>
    createPrismaAdministratorClients(prisma).list({
      page: 1,
      pageSize: 20,
      today,
      now,
      ...(filter === undefined ? {} : { filter }),
    });
  const names = async (filter: ClientDirectoryFilter) =>
    (await list(filter)).items.map(({ name }) => name);

  it('describes the Plan and the day it starts', async () => {
    const rows = (await list()).items;
    expect(rows.find(({ name }) => name === 'Preventa')).toMatchObject({
      subscriptionStatus: 'active',
      planName: 'Paquete de 8 clases',
      remainingClassAllowance: 8,
      planStartsOn: new Date('2026-10-05'),
      planEndsOn: new Date('2026-11-03'),
    });
    expect(rows.find(({ name }) => name === 'Entre planes')).toMatchObject({
      subscriptionStatus: 'active',
      planStartsOn: new Date('2026-10-01'),
    });
    expect(rows.find(({ name }) => name === 'Anulada')).toMatchObject({
      subscriptionStatus: 'expired',
      planStartsOn: null,
    });
  });

  it('lists and counts her with a Plan, not among the expired', async () => {
    await expect(names('active')).resolves.toEqual([
      'Con plan',
      'Entre planes',
      'Preventa',
    ]);
    await expect(names('expired')).resolves.toEqual(['Anulada', 'Vencida']);
    await expect(list()).resolves.toMatchObject({ activePlanClientCount: 3 });
  });

  it('asks nobody to book a Plan that has not started', async () => {
    await expect(names('unbooked')).resolves.toEqual(['Con plan']);
  });
});
