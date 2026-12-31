import { randomUUID } from 'node:crypto';
import { createPrismaEvaluationCommands } from '../../src/booking/evaluations/prisma-evaluation-commands';
import { createPrismaPaymentCommands } from '../../src/booking/payments/prisma-payment-commands';
import { toPrismaBytes } from '../../src/database/prisma-bytes';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import { readNotificationSubjects } from '../../src/notifications/prisma-notification-subjects';
import {
  createCarlaBlocks,
  slotIdAt,
} from './evaluation-bookings-test-support';
import {
  fixtureNow,
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

describe('the notice of an Evaluation payment', () => {
  let world: EvaluationTestWorld;
  let mondayBlockId: string;
  const evaluations = () =>
    createPrismaEvaluationCommands(world.prisma, {
      now: () => fixtureNow,
      recordNotification,
    });
  const payments = (at = fixtureNow) =>
    createPrismaPaymentCommands(world.prisma, { now: () => at });
  const paola = () => world.principalOf('paola.mendoza@example.com');

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
    ({ mondayBlockId } = await createCarlaBlocks(world, evaluations()));
  });
  afterAll(async () => {
    await world?.stop();
  });

  const receiptOf = async (accountId: string) => {
    const id = randomUUID();
    await world.prisma.imageAsset.create({
      data: {
        id,
        ownerAccountId: accountId,
        purpose: 'TRANSFER_RECEIPT',
        state: 'READY',
        pendingObjectKey: `pending/transfer_receipt/${id}`,
        declaredMediaType: 'JPEG',
        declaredByteSize: 1234,
        declaredChecksum: toPrismaBytes(Buffer.alloc(32, 1)),
        createdAt: fixtureNow,
        expiresAt: new Date(fixtureNow.getTime() + 15 * 60_000),
        finalizedAt: fixtureNow,
      },
    });
    return id;
  };
  const noticesOf = (type: string, destinationId: string) =>
    world.prisma.notification.findMany({
      where: { type, destinationId },
      select: {
        id: true,
        type: true,
        readAt: true,
        destinationType: true,
        destinationId: true,
      },
    });

  describe('paid with a transfer', () => {
    let paymentId: string;
    beforeAll(async () => {
      // A Client with a paid Plan under 90 days pays for her Evaluation.
      const email = `${randomUUID().slice(0, 8)}@example.com`;
      await world.prisma.client.create({
        data: {
          name: 'Lucia Leve',
          referralCode: `REF-${randomUUID().slice(0, 8)}`,
          account: {
            create: {
              email,
              activatedAt: fixtureNow,
              emailVerifiedAt: fixtureNow,
            },
          },
          subscriptions: {
            create: {
              planId: deterministicId('plan:paquete-8'),
              planNameSnapshot: 'Paquete de 8 clases',
              durationDaysSnapshot: 30,
              originalClassAllowance: 8,
              remainingClassAllowance: 8,
              startsOn: new Date('2026-09-15T00:00:00.000Z'),
              endsOn: new Date('2026-10-14T00:00:00.000Z'),
              activatedAt: fixtureNow,
            },
          },
        },
      });
      const client = await world.principalOf(email);
      const booked = await evaluations().bookPaidEvaluation(
        await slotIdAt(world.prisma, mondayBlockId, '2026-09-28T15:15:00.000Z'),
        client,
        randomUUID(),
      );
      paymentId = booked.paymentId!;
      await evaluations().attachEvaluationReceipt(
        { paymentId, imageAssetId: await receiptOf(client.accountId) },
        client,
      );
    });

    it('the notice of an evaluation payment names the evaluation', async () => {
      const [notice] = await noticesOf('payment_submitted', paymentId);
      const subjects = await readNotificationSubjects(world.prisma, [notice]);
      expect(subjects.get(notice.id)?.review?.planName).toBe(
        'Evaluación nutricional',
      );
    });

    it('Pagos names the same payment as the evaluation', async () => {
      await expect(
        payments().readPaymentReview({ paymentId }, await paola()),
      ).resolves.toMatchObject({ planName: 'Evaluación nutricional' });
    });
  });
});
