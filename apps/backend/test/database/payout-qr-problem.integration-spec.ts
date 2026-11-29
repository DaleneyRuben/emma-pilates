import { randomUUID } from 'node:crypto';
import { PrismaClient } from '../../src/generated/prisma/client';
import { createPrismaAdapter } from '../../src/database/prisma-adapter';
import { toPrismaBytes } from '../../src/database/prisma-bytes';
import { createPrismaPayoutQrs } from '../../src/back-office/payout-qr/prisma-payout-qrs';
import { createNotificationStore } from '../../src/notifications/prisma-notification-store';
import {
  DatabaseTestContext,
  startDatabaseTestContext,
} from './database-test-context';

const now = new Date('2026-11-28T15:00:00.000Z');
const later = new Date('2026-11-29T15:00:00.000Z');

// Owner, 2026-11-28 (payout QR 1.3.1, approved migration): no last valid
// day; the Administrator reports a problem with an optional reason, the
// person hears it, and her next upload ends it.
describe('payout QR problems (PostgreSQL)', () => {
  let context: DatabaseTestContext;
  let prisma: PrismaClient;
  let gateway: ReturnType<typeof createPrismaPayoutQrs>;

  beforeAll(async () => {
    context = await startDatabaseTestContext();
    prisma = new PrismaClient({
      adapter: createPrismaAdapter(context.databaseUrl),
    });
    gateway = createPrismaPayoutQrs(prisma);
  });

  afterAll(async () => {
    await prisma?.$disconnect();
    await context?.stop();
  });

  const person = async (role: 'TRAINER' | 'ADMINISTRATOR') => {
    const member = await prisma.staffMember.create({
      data: { name: role === 'TRAINER' ? 'Daniela Ortiz' : 'Paola', role },
    });
    const account = await prisma.account.create({
      data: {
        email: `${randomUUID()}@example.com`,
        staffMemberId: member.id,
        activatedAt: now,
      },
    });
    return { staffMemberId: member.id, accountId: account.id };
  };

  const qrUpload = (ownerAccountId: string) =>
    prisma.imageAsset.create({
      data: {
        ownerAccountId,
        purpose: 'PAYOUT_QR',
        state: 'READY',
        pendingObjectKey: `pending/payout_qr/${randomUUID()}`,
        declaredMediaType: 'PNG',
        declaredByteSize: 10,
        declaredChecksum: toPrismaBytes(Buffer.alloc(32, 1)),
        createdAt: new Date(now.getTime() - 60_000),
        expiresAt: new Date(now.getTime() + 60_000),
        finalizedAt: new Date(now.getTime() - 30_000),
        variants: {
          create: [
            {
              kind: 'READABLE',
              visibility: 'PRIVATE',
              storageKey: `private/payout_qr/${randomUUID()}/readable`,
              mediaType: 'JPEG',
              byteSize: 3,
              width: 800,
              height: 800,
            },
          ],
        },
      },
    });

  const actorOf = (accountId: string, role: 'TRAINER' | 'ADMINISTRATOR') => ({
    accountId,
    role,
    impersonationId: null,
  });

  const upload = async (
    daniela: { staffMemberId: string; accountId: string },
    at: Date,
  ) =>
    gateway.replace({
      ...daniela,
      imageAssetId: (await qrUpload(daniela.accountId)).id,
      validUntil: null,
      actor: actorOf(daniela.accountId, 'TRAINER'),
      now: at,
    });

  it('keeps a QR with no last valid day', async () => {
    const daniela = await person('TRAINER');

    const qr = await upload(daniela, now);

    expect(qr).toEqual({
      id: expect.any(String) as string,
      validUntil: null,
      uploadedAt: now,
      problem: null,
    });
  });

  it('keeps the problem, tells her, hides the image, and ends with her next upload', async () => {
    const daniela = await person('TRAINER');
    const paola = await person('ADMINISTRATOR');
    const qr = await upload(daniela, now);

    const flagged = await gateway.reportProblem({
      staffMemberId: daniela.staffMemberId,
      reason: 'No se puede leer',
      reporterAccountId: paola.accountId,
      actor: actorOf(paola.accountId, 'ADMINISTRATOR'),
      now,
    });

    expect(flagged).toEqual({
      ...qr,
      problem: { reportedAt: now, reason: 'No se puede leer' },
    });
    await expect(
      prisma.staffPayoutQr.findUniqueOrThrow({
        where: { id: qr.id },
        select: { problemReportedByAccountId: true },
      }),
    ).resolves.toEqual({ problemReportedByAccountId: paola.accountId });
    await expect(
      prisma.notification.findMany({
        where: { accountId: daniela.accountId },
        select: {
          type: true,
          title: true,
          message: true,
          destinationType: true,
        },
      }),
    ).resolves.toEqual([
      {
        type: 'payout_qr_problem',
        title: 'Tu QR de cobro tiene un problema',
        message:
          'Administración avisó: «No se puede leer» Sube uno nuevo para que puedan pagarte.',
        destinationType: 'payout_qr',
      },
    ]);
    await expect(
      gateway.readImage({
        payoutQrId: qr.id,
        variant: 'readable',
        staffMemberId: null,
      }),
    ).resolves.toMatchObject({ problemReported: true });
    await expect(
      prisma.auditRecord.count({
        where: {
          actionCode: 'staff_member.payout_qr_problem_reported',
          targetId: daniela.accountId,
        },
      }),
    ).resolves.toBe(1);

    const fresh = await upload(daniela, later);
    await expect(gateway.findCurrent(daniela.staffMemberId)).resolves.toEqual({
      ...fresh,
      problem: null,
    });
  });

  it('says it without a quote when no reason is given, and reports nothing without a QR', async () => {
    const daniela = await person('TRAINER');
    const paola = await person('ADMINISTRATOR');
    const report = () =>
      gateway.reportProblem({
        staffMemberId: daniela.staffMemberId,
        reason: null,
        reporterAccountId: paola.accountId,
        actor: actorOf(paola.accountId, 'ADMINISTRATOR'),
        now,
      });

    await expect(report()).resolves.toBeNull();
    await upload(daniela, now);
    await report();

    await expect(
      prisma.notification.findFirstOrThrow({
        where: { accountId: daniela.accountId },
        select: { message: true },
      }),
    ).resolves.toEqual({
      message:
        'Administración avisó que tu QR de cobro tiene un problema. Sube uno nuevo para que puedan pagarte.',
    });
  });

  // The expiry notices of TestFlight 1.3.0 asked for a new QR over an expiry
  // that no longer exists: they stay in the database, out of sight.
  it('leaves the old expiry notices out of the list and the unread count', async () => {
    const daniela = await person('TRAINER');
    for (const type of [
      'payout_qr_expiring',
      'payout_qr_expired',
      'payment_confirmed',
    ]) {
      await prisma.notification.create({
        data: {
          accountId: daniela.accountId,
          category: 'REMINDER',
          type,
          businessEventKey: `${type}:${randomUUID()}`,
          title: type,
          message: 'Mensaje',
          createdAt: now,
        },
      });
    }
    const store = createNotificationStore(prisma);

    const page = await store.findPage({
      accountId: daniela.accountId,
      after: null,
      limit: 10,
    });
    expect(page.map((notification) => notification.type)).toEqual([
      'payment_confirmed',
    ]);
    await expect(store.countUnread(daniela.accountId)).resolves.toBe(1);
    await expect(
      prisma.notification.count({ where: { accountId: daniela.accountId } }),
    ).resolves.toBe(3);
  });
});
