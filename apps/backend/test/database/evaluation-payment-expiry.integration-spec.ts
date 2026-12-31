import { randomUUID } from 'node:crypto';
import { createExpiringEvaluationPaymentsJob } from '../../src/booking/evaluations/evaluation-payment-expiry';
import { createPrismaEvaluationCommands } from '../../src/booking/evaluations/prisma-evaluation-commands';
import { createPrismaPaymentCommands } from '../../src/booking/payments/prisma-payment-commands';
import { isolateStoreReview } from '../../src/database/store-review-isolation';
import { runInStoreReviewScope } from '../../src/database/store-review-scope';
import { toPrismaBytes } from '../../src/database/prisma-bytes';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import { readNotificationSubjects } from '../../src/notifications/prisma-notification-subjects';
import {
  createCarlaBlocks,
  slotIdAt,
} from './evaluation-bookings-test-support';
import {
  EvaluationTestWorld,
  fixtureNow,
  startEvaluationTestWorld,
} from './evaluation-test-support';

// Bolivia is UTC-4: 16:00 there is 20:00 UTC.
const atFour = new Date('2026-09-21T20:00:00.000Z');
const nextDay = (time: string) => new Date(`2026-09-22T${time}:00.000Z`);

// V07-04 (owner, 2026-12-31): a paid Evaluation's transfer lapses a day after
// it was sent. The Administrator is told before, and the Client after, with
// what really happened.
describe('a paid Evaluation about to lapse', () => {
  let world: EvaluationTestWorld;
  let mondayBlockId: string;
  let mondays = 0;

  const evaluations = (at: Date) =>
    createPrismaEvaluationCommands(world.prisma, { now: () => at });
  const payments = (at: Date) =>
    createPrismaPaymentCommands(world.prisma, { now: () => at });
  const remind = (at: Date) =>
    createExpiringEvaluationPaymentsJob(
      world.prisma,
      () => at,
      recordNotification,
    ).execute();

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
    ({ mondayBlockId } = await createCarlaBlocks(
      world,
      evaluations(fixtureNow),
    ));
  });
  afterAll(async () => {
    await world?.stop();
  });

  const attach = async (
    paymentId: string,
    client: Awaited<ReturnType<EvaluationTestWorld['principalOf']>>,
    at: Date,
  ) => {
    const imageAssetId = randomUUID();
    await world.prisma.imageAsset.create({
      data: {
        id: imageAssetId,
        ownerAccountId: client.accountId,
        purpose: 'TRANSFER_RECEIPT',
        state: 'READY',
        pendingObjectKey: `pending/transfer_receipt/${imageAssetId}`,
        declaredMediaType: 'JPEG',
        declaredByteSize: 1234,
        declaredChecksum: toPrismaBytes(Buffer.alloc(32, 1)),
        createdAt: at,
        expiresAt: new Date(at.getTime() + 15 * 60 * 1_000),
        finalizedAt: at,
      },
    });
    await evaluations(at).attachEvaluationReceipt(
      { paymentId, imageAssetId },
      client,
    );
  };

  const hold = async (
    at: Date,
    { receipt = true, storeReview = false } = {},
  ) => {
    const email = `${randomUUID().slice(0, 8)}@example.com`;
    await world.prisma.client.create({
      data: {
        name: 'Carla Mendoza',
        referralCode: `REF-${randomUUID().slice(0, 8)}`,
        account: {
          create: {
            email,
            activatedAt: fixtureNow,
            emailVerifiedAt: fixtureNow,
            storeReview,
          },
        },
        subscriptions: {
          create: {
            planId: deterministicId('plan:paquete-8'),
            planNameSnapshot: 'Paquete de 8 clases',
            durationDaysSnapshot: 30,
            originalClassAllowance: 8,
            remainingClassAllowance: 8,
            startsOn: new Date('2026-09-01T00:00:00.000Z'),
            endsOn: new Date('2026-11-30T00:00:00.000Z'),
            activatedAt: fixtureNow,
          },
        },
      },
    });
    const client = await world.principalOf(email);
    const free = await world.prisma.evaluationSlot.findMany({
      where: {
        availabilityBlockId: mondayBlockId,
        startsAt: { gte: new Date('2026-09-28T00:00:00.000Z') },
        state: 'PUBLISHED',
      },
      orderBy: { startsAt: 'asc' },
      select: { startsAt: true },
    });
    const booked = await evaluations(at).bookPaidEvaluation(
      await slotIdAt(
        world.prisma,
        mondayBlockId,
        free[mondays++].startsAt.toISOString(),
      ),
      client,
      randomUUID(),
    );
    const paymentId = booked.paymentId!;
    if (receipt) await attach(paymentId, client, at);
    return { paymentId, evaluationId: booked.id, client };
  };

  const adminNotices = async (paymentId: string) =>
    world.prisma.notification.findMany({
      where: {
        accountId: (await world.principalOf('paola.mendoza@example.com'))
          .accountId,
        destinationId: paymentId,
        deletedAt: null,
      },
      select: { type: true, title: true, message: true, readAt: true },
    });
  const lapsedNotice = (accountId: string) =>
    world.prisma.notification.findMany({
      where: { accountId, type: 'evaluation_payment_expired' },
      select: {
        title: true,
        message: true,
        destinationType: true,
      },
    });

  it('tells the Administrator four hours before, once, in place of the first notice', async () => {
    const { paymentId } = await hold(atFour);

    await remind(nextDay('15:59'));
    await expect(adminNotices(paymentId)).resolves.toMatchObject([
      { type: 'payment_submitted' },
    ]);

    await remind(nextDay('16:00'));
    await remind(nextDay('16:01'));
    await expect(adminNotices(paymentId)).resolves.toEqual([
      {
        type: 'payment_expiring',
        title: 'Un pago vence hoy a las 16:00',
        message: 'Revísalo antes de esa hora.',
        readAt: null,
      },
    ]);
    const notice = await world.prisma.notification.findFirstOrThrow({
      where: { destinationId: paymentId, type: 'payment_expiring' },
      select: {
        id: true,
        type: true,
        destinationType: true,
        destinationId: true,
      },
    });
    const subjects = await readNotificationSubjects(world.prisma, [notice]);
    expect(subjects.get(notice.id)?.review).toMatchObject({
      clientName: 'Carla Mendoza',
      planName: 'Evaluación nutricional',
      outcome: 'pending',
      expiresAt: nextDay('20:00'),
    });

    // The decision settles it, as the first one.
    await payments(nextDay('17:00')).confirmTransfer(
      { paymentId },
      await world.principalOf('paola.mendoza@example.com'),
    );
    await expect(adminNotices(paymentId)).resolves.toMatchObject([
      { readAt: nextDay('17:00') },
    ]);
    const decided = await readNotificationSubjects(world.prisma, [notice]);
    expect(decided.get(notice.id)?.review).toMatchObject({
      outcome: 'approved',
      expiresAt: null,
    });
  });

  it('tells her at 20:00 the evening before when it would fall at night', async () => {
    // Sent at 10:00, it lapses at 10:00: four hours before is 06:00.
    const { paymentId } = await hold(new Date('2026-09-21T14:00:00.000Z'));

    await remind(new Date('2026-09-21T23:59:00.000Z'));
    await expect(adminNotices(paymentId)).resolves.toMatchObject([
      { type: 'payment_submitted' },
    ]);
    await remind(nextDay('00:00'));
    await expect(adminNotices(paymentId)).resolves.toMatchObject([
      { title: 'Un pago vence mañana a las 10:00' },
    ]);
  });

  it('asks for nothing when no receipt came or the Evaluation comes first', async () => {
    const { paymentId } = await hold(atFour, { receipt: false });
    await remind(nextDay('16:30'));
    await expect(adminNotices(paymentId)).resolves.toEqual([]);

    // Monday's Evaluation is before Sunday's transfer would lapse: it stays.
    const soon = await hold(new Date('2026-09-27T20:00:00.000Z'));
    const { slot } = await world.prisma.evaluation.findUniqueOrThrow({
      where: { id: soon.evaluationId },
      select: { slot: { select: { startsAt: true } } },
    });
    const lapse = new Date('2026-09-28T20:00:00.000Z');
    expect(slot.startsAt.getTime()).toBeLessThan(lapse.getTime());
    await remind(new Date('2026-09-28T13:00:00.000Z'));
    await expect(adminNotices(soon.paymentId)).resolves.toMatchObject([
      { type: 'payment_submitted' },
    ]);
  });

  it('tells the Client nobody checked her payment in time', async () => {
    const { client } = await hold(atFour);
    await evaluations(nextDay('20:00')).releaseExpiredEvaluationHolds();
    await evaluations(nextDay('20:01')).releaseExpiredEvaluationHolds();
    await expect(lapsedNotice(client.accountId)).resolves.toEqual([
      {
        title: 'Evaluación cancelada',
        message: 'No revisamos tu pago a tiempo. Si ya pagaste, escríbenos.',
        destinationType: 'evaluation',
      },
    ]);
  });

  it('never says so when it was her receipt that did not come', async () => {
    const without = await hold(atFour, { receipt: false });
    const rejected = await hold(atFour);
    await payments(nextDay('14:00')).rejectTransfer(
      { paymentId: rejected.paymentId, reason: 'El monto no coincide.' },
      await world.principalOf('paola.mendoza@example.com'),
    );

    await evaluations(nextDay('20:00')).releaseExpiredEvaluationHolds();
    await expect(lapsedNotice(without.client.accountId)).resolves.toMatchObject(
      [
        {
          message:
            'No recibimos tu comprobante a tiempo. Si ya pagaste, escríbenos.',
        },
      ],
    );
    await expect(lapsedNotice(rejected.client.accountId)).resolves.toEqual([]);

    await evaluations(
      new Date('2026-09-23T14:00:00.000Z'),
    ).releaseExpiredEvaluationHolds();
    await expect(
      lapsedNotice(rejected.client.accountId),
    ).resolves.toMatchObject([
      {
        message:
          'No recibimos otro comprobante a tiempo. Si ya pagaste, escríbenos.',
      },
    ]);
  });

  it('sounds once for a receipt that comes inside those four hours', async () => {
    const { paymentId, client } = await hold(atFour, { receipt: false });
    await attach(paymentId, client, nextDay('17:00'));
    const all = await world.prisma.notification.findMany({
      where: { destinationId: paymentId },
      select: { type: true },
      distinct: ['type'],
    });
    expect(all).toEqual([{ type: 'payment_expiring' }]);
    await expect(remind(nextDay('17:01'))).resolves.toEqual({ sent: 0 });
  });

  // ADR-0114: the review side has no Administrator, and the real ones never
  // hear of a store reviewer's payment.
  it('says nothing of a store reviewer’s payment', async () => {
    const { paymentId } = await hold(atFour, { storeReview: true });
    await runInStoreReviewScope('all', () =>
      createExpiringEvaluationPaymentsJob(
        isolateStoreReview(world.prisma),
        () => nextDay('16:00'),
        recordNotification,
      ).execute(),
    );
    await expect(
      world.prisma.notification.count({
        where: { destinationId: paymentId, type: 'payment_expiring' },
      }),
    ).resolves.toBe(0);
  });
});
