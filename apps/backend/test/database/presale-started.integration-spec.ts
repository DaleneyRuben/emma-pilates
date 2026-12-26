import { randomUUID } from 'node:crypto';
import { PrismaClient } from '../../src/generated/prisma/client';
import { createPresaleStartedJob } from '../../src/booking/presale/presale-started-job';
import { readCurrentStudioSettings } from '../../src/booking/studio-settings/prisma-studio-settings';
import { createPrismaAdapter } from '../../src/database/prisma-adapter';
import { applyDevelopmentFixtures } from '../../src/development-fixtures/apply-development-fixtures';
import { buildDevelopmentFixtures } from '../../src/development-fixtures/development-fixtures';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import { boliviaDate } from '../../src/time/bolivia-time';
import {
  DatabaseTestContext,
  startDatabaseTestContext,
} from './database-test-context';

const asked = new Date('2026-12-17T14:00:00.000Z');
const later = new Date('2026-12-20T15:00:00.000Z');

// Follow-up 338b (owner approved 2026-12-17): once a Plan is visible, every
// Client who asked «Avísame» hears «¡Empezó la preventa…!» once; a request
// made after it started is told on the next sweep.
describe('the preventa notice worker (PostgreSQL)', () => {
  let context: DatabaseTestContext;
  let prisma: PrismaClient;
  let clock: Date;
  const fixtures = buildDevelopmentFixtures({ today: boliviaDate(new Date()) });

  const job = () =>
    createPresaleStartedJob(prisma, () => clock, recordNotification);

  const hideEveryPlan = () =>
    prisma.plan.updateMany({
      where: { hiddenAt: null },
      data: { hiddenAt: asked },
    });

  const showOnePlan = async () => {
    const plan = await prisma.plan.findFirstOrThrow({
      where: { priceCentavos: { gt: 0 } },
      orderBy: { displayOrder: 'asc' },
    });
    await prisma.plan.update({
      where: { id: plan.id },
      data: { hiddenAt: null },
    });
  };

  const newClient = async (
    name: string,
    account: {
      deletedAt?: Date;
      disabledAt?: Date;
      storeReview?: boolean;
    } = {},
  ) => {
    const client = await prisma.client.create({
      data: { name, referralCode: `REF-${randomUUID()}` },
    });
    const created = await prisma.account.create({
      data: {
        email: `${randomUUID()}@example.com`,
        activatedAt: asked,
        emailVerifiedAt: asked,
        clientId: client.id,
        ...account,
      },
    });
    return { clientId: client.id, accountId: created.id };
  };

  const ask = (clientId: string, at = asked, deletedAt: Date | null = null) =>
    prisma.presaleInterest.create({
      data: { clientId, requestedAt: at, deletedAt },
    });

  const noticesOf = (accountId: string) =>
    prisma.notification.findMany({
      where: { accountId, type: 'presale_started' },
    });

  beforeAll(async () => {
    context = await startDatabaseTestContext({ opened: false });
    prisma = new PrismaClient({
      adapter: createPrismaAdapter(context.databaseUrl),
    });
    await applyDevelopmentFixtures(prisma, {
      fixtures,
      passwordHash: 'not-a-real-hash',
    });
  });

  afterAll(async () => {
    await prisma?.$disconnect();
    await context?.stop();
  });

  const setOpening = async (openingDate: Date | null) => {
    const { id } = await prisma.account.findFirstOrThrow({
      where: { email: 'paola.mendoza@example.com', deletedAt: null },
      select: { id: true },
    });
    const current = await readCurrentStudioSettings(prisma);
    await prisma.studioSettingsVersion.create({
      data: {
        ...current,
        version: current.version + 1,
        openingDate,
        createdByAccountId: id,
      },
    });
  };

  it('waits for a visible Plan and an opening date, then tells each Client once', async () => {
    await setOpening(null);
    await hideEveryPlan();
    const gilian = await newClient('Gilian Torres');
    const natalia = await newClient('Natalia Vaca');
    await ask(gilian.clientId);
    await ask(natalia.clientId);

    clock = later;
    await expect(job().execute()).resolves.toEqual({ sent: 0 });
    expect(await noticesOf(gilian.accountId)).toEqual([]);

    await showOnePlan();
    // Owner, 2026-12-26: nothing is sold before there is an opening date.
    await expect(job().execute()).resolves.toEqual({ sent: 0 });
    expect(await noticesOf(gilian.accountId)).toEqual([]);
    await setOpening(new Date('2027-01-18'));
    await expect(job().execute()).resolves.toEqual({ sent: 2 });
    await expect(job().execute()).resolves.toEqual({ sent: 0 });

    expect(await noticesOf(gilian.accountId)).toEqual([
      expect.objectContaining({
        category: 'ANNOUNCEMENT',
        type: 'presale_started',
        businessEventKey: `presale-started:${gilian.clientId}`,
        title: '¡Empezó la preventa de Emma Pilates Studio!',
        message: 'Ya puedes elegir tu plan en la app.',
        destinationType: 'plans',
        destinationId: null,
        createdAt: later,
      }),
    ]);
    expect(await noticesOf(natalia.accountId)).toHaveLength(1);
    await expect(
      prisma.presaleInterest.findUniqueOrThrow({
        where: { clientId: gilian.clientId },
        select: { notifiedAt: true },
      }),
    ).resolves.toEqual({ notifiedAt: later });
  });

  // Owner decision 1: a request made after the preventa started still counts.
  it('tells a Client who asks after the preventa started', async () => {
    const jimena = await newClient('Jimena Soria');
    await ask(jimena.clientId, later);

    clock = new Date(later.getTime() + 60_000);
    await expect(job().execute()).resolves.toEqual({ sent: 1 });
    expect(await noticesOf(jimena.accountId)).toHaveLength(1);
  });

  // Review of PR #458: a request stamped after the sweep's own instant (the
  // API's clock a little ahead) waits for the next sweep instead of failing
  // notified_at >= requested_at.
  it('leaves a request newer than its instant for the next sweep', async () => {
    const valeria = await newClient('Valeria Rojas');
    const sweep = new Date(later.getTime() + 3 * 60_000);
    await ask(valeria.clientId, new Date(sweep.getTime() + 500));

    clock = sweep;
    await expect(job().execute()).resolves.toEqual({ sent: 0 });

    clock = new Date(sweep.getTime() + 60_000);
    await expect(job().execute()).resolves.toEqual({ sent: 1 });
    expect(await noticesOf(valeria.accountId)).toHaveLength(1);
  });

  // Review of PR #458: a notice that fails leaves her untold, for the next
  // sweep to retry.
  it('keeps a request untold when its notice fails', async () => {
    const lucia = await newClient('Lucía Arce');
    await ask(lucia.clientId);
    clock = new Date(later.getTime() + 5 * 60_000);

    await expect(
      createPresaleStartedJob(
        prisma,
        () => clock,
        () => Promise.reject(new Error('push queue down')),
      ).execute(),
    ).rejects.toThrow();
    await expect(
      prisma.presaleInterest.findUniqueOrThrow({
        where: { clientId: lucia.clientId },
        select: { notifiedAt: true },
      }),
    ).resolves.toEqual({ notifiedAt: null });

    await expect(job().execute()).resolves.toEqual({ sent: 1 });
  });

  // Owner decision 2, and the store-review wall (AFT-039).
  it('leaves out closed, disabled and store-review Accounts', async () => {
    const closed = await newClient('Cerrada', { deletedAt: asked });
    const removed = await newClient('Pedido quitado');
    const disabled = await newClient('Desactivada', { disabledAt: asked });
    const reviewer = await newClient('Revisora', { storeReview: true });
    await ask(closed.clientId);
    await ask(removed.clientId, asked, later);
    await ask(disabled.clientId);
    await ask(reviewer.clientId);

    clock = new Date(later.getTime() + 2 * 60_000);
    await expect(job().execute()).resolves.toEqual({ sent: 0 });
    for (const client of [closed, removed, disabled, reviewer]) {
      expect(await noticesOf(client.accountId)).toEqual([]);
    }
  });
});
