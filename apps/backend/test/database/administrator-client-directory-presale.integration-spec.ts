import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../src/generated/prisma/client';
import { createPrismaAdministratorClients } from '../../src/booking/clients/prisma-administrator-clients';
import {
  DatabaseTestContext,
  startDatabaseTestContext,
} from './database-test-context';

const today = new Date('2026-12-17T00:00:00.000Z');
const now = new Date('2026-12-17T15:00:00.000Z');

// Follow-up 338b (RW-clientas-avisame): Clientas' «Avísame · N» chip lists
// the Clients who asked to hear when the preventa starts, newest first, with
// the day each asked; a closed Account's request is left out (owner,
// 2026-12-17).
describe('Administrator Client directory «Avísame» (PostgreSQL)', () => {
  let context: DatabaseTestContext;
  let prisma: PrismaClient;
  const directory = () => createPrismaAdministratorClients(prisma);

  const client = async (
    name: string,
    request?: { at: string; removed?: true },
    closed?: true,
  ) => {
    const created = await prisma.client.create({
      data: {
        name,
        phone: name === 'Jimena Soria' ? null : '+59170000021',
        referralCode: `REF-${randomUUID().slice(0, 8)}`,
        deletedAt: closed ? now : null,
        account: {
          create: {
            email: `${randomUUID()}@example.com`,
            activatedAt: new Date('2026-12-01T12:00:00.000Z'),
          },
        },
      },
      select: { id: true },
    });
    if (request !== undefined) {
      await prisma.presaleInterest.create({
        data: {
          clientId: created.id,
          requestedAt: new Date(request.at),
          deletedAt: request.removed ? now : null,
        },
      });
    }
    return created.id;
  };

  beforeAll(async () => {
    context = await startDatabaseTestContext();
    prisma = new PrismaClient({ adapter: new PrismaPg(context.pool) });
    await client('Ana Antigua', { at: '2026-12-10T14:00:00.000Z' });
    await client('Gilian Torres', { at: '2026-12-17T14:00:00.000Z' });
    await client('Jimena Soria', { at: '2026-12-14T14:00:00.000Z' });
    await client('Quitada', { at: '2026-12-16T14:00:00.000Z', removed: true });
    await client('Cerrada', { at: '2026-12-15T14:00:00.000Z' }, true);
    await client('Sin Pedido');
  });

  afterAll(async () => {
    await prisma?.$disconnect();
    await context?.stop();
  });

  it('lists who asked, newest first, with the day each asked', async () => {
    const page = await directory().list({
      page: 1,
      pageSize: 20,
      filter: 'presale',
      today,
      now,
    });

    expect(
      page.items.map(({ name, phone, presaleRequestedAt }) => ({
        name,
        phone,
        presaleRequestedAt,
      })),
    ).toEqual([
      {
        name: 'Gilian Torres',
        phone: '+59170000021',
        presaleRequestedAt: new Date('2026-12-17T14:00:00.000Z'),
      },
      {
        name: 'Jimena Soria',
        phone: null,
        presaleRequestedAt: new Date('2026-12-14T14:00:00.000Z'),
      },
      {
        name: 'Ana Antigua',
        phone: '+59170000021',
        presaleRequestedAt: new Date('2026-12-10T14:00:00.000Z'),
      },
    ]);
    expect(page.totalItems).toBe(3);
    expect(page.presaleClientCount).toBe(3);
  });

  // Audit V04-7: the line kept promising a notice that had already gone out.
  it('says they were told once nobody who can hear it still waits', async () => {
    const told = async () =>
      (await directory().list({ page: 1, pageSize: 20, today, now }))
        .presaleTold;
    const tell = (...names: string[]) =>
      prisma.presaleInterest.updateMany({
        where: { client: { name: { in: names } } },
        data: { notifiedAt: now },
      });

    expect(await told()).toBe(false);
    await tell('Ana Antigua', 'Jimena Soria');
    expect(await told()).toBe(false);
    await tell('Gilian Torres');
    // «Quitada» and «Cerrada» are never told and hold nothing back.
    expect(await told()).toBe(true);
    await prisma.presaleInterest.updateMany({ data: { notifiedAt: null } });
  });

  it('counts the chip and keeps the name order without the filter', async () => {
    const page = await directory().list({
      page: 1,
      pageSize: 20,
      today,
      now,
    });

    expect(page.presaleClientCount).toBe(3);
    expect(page.items.map(({ name }) => name)).toEqual([
      'Ana Antigua',
      'Gilian Torres',
      'Jimena Soria',
      'Quitada',
      'Sin Pedido',
    ]);
    expect(
      page.items.find(({ name }) => name === 'Quitada')?.presaleRequestedAt,
    ).toBeNull();
  });
});
