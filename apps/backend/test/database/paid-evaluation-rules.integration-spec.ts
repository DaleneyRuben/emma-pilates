import { randomUUID } from 'node:crypto';
import { nutritionistEvaluationsOfMonth } from '../../src/booking/evaluations/nutritionist-month-evaluations';
import { createPrismaEvaluationCommands } from '../../src/booking/evaluations/prisma-evaluation-commands';
import { createPrismaPaymentCommands } from '../../src/booking/payments/prisma-payment-commands';
import { toPrismaBytes } from '../../src/database/prisma-bytes';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import type { AuthenticatedPrincipal } from '../../src/system-identity/authentication/resolve-authenticated-principal';
import {
  createCarlaBlocks,
  slotIdAt,
} from './evaluation-bookings-test-support';
import {
  branchIdOf,
  codeOf,
  fixtureNow,
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

// Audit of 2026-12-30: V07-01, V07-02, V07-03, V07-10 and V07-11.
describe('paid Evaluation rules', () => {
  let world: EvaluationTestWorld;
  let monday: string;
  const at = (instant: string) => new Date(instant);
  const evaluations = (now: Date = fixtureNow) =>
    createPrismaEvaluationCommands(world.prisma, { now: () => now });
  const payments = (now: Date = fixtureNow) =>
    createPrismaPaymentCommands(world.prisma, { now: () => now });
  const admin = () => world.principalOf('paola.mendoza@example.com');
  const carla = () => world.principalOf('carla@example.com');
  const slot = (startsAt: string, block = monday) =>
    slotIdAt(world.prisma, block, startsAt);

  // A Client whose 30-day plan starts on `day`.
  const buyer = async (key: string, day = '2026-09-21') => {
    const email = `${key}@rules.example.com`;
    const client = await world.prisma.client.create({
      data: {
        name: `Clienta ${key}`,
        referralCode: `REF-${randomUUID().slice(0, 8)}`,
        account: {
          create: {
            email,
            activatedAt: fixtureNow,
            emailVerifiedAt: fixtureNow,
          },
        },
      },
      select: { id: true },
    });
    await payments(at(`${day}T14:00:00.000Z`)).recordCashPayment(
      {
        clientId: client.id,
        planId: deterministicId('plan:paquete-8'),
        branchId: branchIdOf('centro'),
        startsOn: day,
      },
      await world.principalOf('camila.rojas@example.com'),
      randomUUID(),
    );
    return world.principalOf(email);
  };
  const book = async (
    client: AuthenticatedPrincipal,
    slotId: string,
    now = fixtureNow,
  ) => {
    const booked = await evaluations(now).bookPaidEvaluation(
      slotId,
      client,
      randomUUID(),
    );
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
        createdAt: now,
        expiresAt: new Date(now.getTime() + 15 * 60_000),
        finalizedAt: now,
      },
    });
    await evaluations(now).attachEvaluationReceipt(
      { paymentId: booked.paymentId!, imageAssetId },
      client,
    );
    return { id: booked.id, paymentId: booked.paymentId! };
  };
  const confirm = async (paymentId: string) =>
    payments().confirmTransfer({ paymentId }, await admin());
  const rowOf = (id: string) =>
    world.prisma.evaluation.findUniqueOrThrow({
      where: { id },
      select: {
        state: true,
        attendedAt: true,
        slotReleasedAt: true,
        payment: { select: { state: true } },
      },
    });

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
    ({ mondayBlockId: monday } = await createCarlaBlocks(world, evaluations()));
  });
  afterAll(async () => {
    await world?.stop();
  });

  it('says which times her plan reaches, and only those can be booked', async () => {
    // 30 days from 7 September: until 6 October.
    const client = await buyer('coverage', '2026-09-07');
    const list = await evaluations().listBookableSlots({}, client);
    const seen = async (startsAt: string) => {
      const id = await slot(startsAt);
      const listed = list.days
        .flatMap((day) => day.slots)
        .find((item) => item.id === id);
      const alone = await evaluations().readEvaluationSlot(id, client);
      return [listed?.coveredByPlan, alone.coveredByPlan, alone.bookable];
    };
    const within = '2026-10-05T13:00:00.000Z';
    const after = '2026-10-12T13:00:00.000Z';
    expect(await seen(within)).toEqual([true, true, true]);
    expect(await seen(after)).toEqual([false, false, false]);

    await expect(
      codeOf(
        evaluations().bookPaidEvaluation(
          await slot(after),
          client,
          randomUUID(),
        ),
      ),
    ).resolves.toBe('no_eligible_subscription');
    // One already paid may still be moved there.
    const paid = await book(client, await slot(within));
    await confirm(paid.paymentId);
    await expect(
      codeOf(
        evaluations().rescheduleClientEvaluation(
          paid.id,
          await slot(after),
          client,
          randomUUID(),
        ),
      ),
    ).resolves.toBe('resolved');
  });

  it('never releases a paid Evaluation that already started', async () => {
    const client = await buyer('started');
    const paid = await book(client, await slot('2026-09-28T13:00:00.000Z'));
    await confirm(paid.paymentId);
    const afternoon = at('2026-09-28T19:00:00.000Z');
    await expect(
      codeOf(
        evaluations(afternoon).cancelEvaluationAsStaff(paid.id, await admin()),
      ),
    ).resolves.toBe('evaluation_started');
    await expect(rowOf(paid.id)).resolves.toMatchObject({
      state: 'BOOKED',
      slotReleasedAt: null,
    });
    const held = await nutritionistEvaluationsOfMonth(world.prisma, {
      month: at('2026-09-01T00:00:00.000Z'),
      now: afternoon,
    });
    expect(held.map((row) => row.id)).toContain(paid.id);
  });

  it('rejects a bad transfer although «Asistió» is marked', async () => {
    const booking = at('2026-10-11T19:00:00.000Z');
    const during = at('2026-10-12T17:00:00.000Z');
    const evening = at('2026-10-12T22:00:00.000Z');
    const client = await buyer('attended');
    const paid = await book(
      client,
      await slot('2026-10-12T16:00:00.000Z'),
      booking,
    );
    await evaluations(during).recordEvaluationAttended(paid.id, await carla());
    await payments(evening).rejectTransfer(
      { paymentId: paid.paymentId, reason: 'El monto no coincide.' },
      await admin(),
    );
    // The worker leaves it as it was: it took place.
    await evaluations(
      at('2026-10-14T14:00:00.000Z'),
    ).releaseExpiredEvaluationHolds();
    await expect(rowOf(paid.id)).resolves.toMatchObject({
      state: 'BOOKED',
      attendedAt: during,
      payment: { state: 'REJECTED' },
    });
    const past = await evaluations(evening).listClientEvaluations(
      { scope: 'past' },
      client,
    );
    expect(past.items.find((item) => item.id === paid.id)).toMatchObject({
      paymentState: 'rejected',
      priceCentavos: 0,
      receiptUploadable: false,
    });
  });

  describe('a time the Nutritionist removed', () => {
    it.each([
      ['its Client moves it', '10:00', '10:45', '2026-10-02T14:00:00.000Z'],
      ['nobody reviews it', '11:00', '11:45', '2026-10-02T15:00:00.000Z'],
    ])('is not offered again once %s', async (how, from, until, startsAt) => {
      const { id: block } = await evaluations().createAvailabilityBlock(
        {
          branchId: branchIdOf('centro'),
          weekday: 5,
          startsAtLocal: from,
          endsAtLocal: until,
          effectiveFrom: at('2026-09-21T00:00:00.000Z'),
        },
        await carla(),
        randomUUID(),
      );
      const id = await slot(startsAt, block);
      const moves = how === 'its Client moves it';
      const client = await buyer(`removed-${from.slice(0, 2)}`);
      const made = await book(client, id);
      if (moves) await confirm(made.paymentId);
      await evaluations().endAvailabilityBlock(
        { blockId: block, effectiveFrom: at('2026-09-25T00:00:00.000Z') },
        await carla(),
      );
      const now = moves ? fixtureNow : at('2026-09-22T15:30:00.000Z');
      if (moves) {
        await evaluations().rescheduleClientEvaluation(
          made.id,
          await slot('2026-09-28T15:15:00.000Z'),
          client,
          randomUUID(),
        );
      } else {
        await evaluations(now).releaseExpiredEvaluationHolds();
        await evaluations(now).materializeAvailability();
        expect((await rowOf(made.id)).state).toBe('CANCELLED');
      }
      const other = await buyer(`other-${from.slice(0, 2)}`);
      const list = await evaluations(now).listBookableSlots({}, other);
      expect(
        list.days.flatMap((day) => day.slots).map((item) => item.id),
      ).not.toContain(id);
      await expect(
        codeOf(evaluations(now).bookPaidEvaluation(id, other, randomUUID())),
      ).resolves.toBe('evaluation_slot_unavailable');
    });
  });

  it('tells the Nutritionist once when a paid one is booked', async () => {
    const client = await buyer('told');
    const made = await book(client, await slot('2026-10-12T14:30:00.000Z'));
    await confirm(made.paymentId);
    await expect(
      world.prisma.notification.findMany({
        where: {
          accountId: (await carla()).accountId,
          businessEventKey: { contains: made.id },
        },
        select: { type: true },
      }),
    ).resolves.toEqual([{ type: 'evaluation_booked' }]);
  });
});
