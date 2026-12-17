import { randomUUID } from 'node:crypto';
import { createPrismaPayStatements } from '../../src/back-office/payroll/prisma-pay-statements';
import { trainerMonthFacts } from '../../src/back-office/payroll/trainer-pay-facts';
import { createAssistantClientRepository } from '../../src/booking/assistant/prisma-assistant-client-repository';
import { moveConsumptionToBooking } from '../../src/booking/commands/restore-class';
import { cancelBelowMinimum } from '../../src/booking/sessions/prisma-minimum-bookings-cancellation';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import {
  startStoreReviewWorld,
  type StoreReviewWorld,
} from './store-review-test-support';

const september = new Date(Date.UTC(2026, 8, 1));
const october = new Date(Date.UTC(2026, 9, 1));
const hour = 60 * 60 * 1_000;

// Production, 2026-12-17: the REL-016 reviewer Trainer (her Account carries
// the store-review mark) was made before the wall and taught classes in a
// real Branch. The hourly trainer_pay_draft job read her draft through raw
// SQL, then could not find it behind the wall (P2025), and every Staff
// Member after her in the loop went undrafted.
describe('rows made before the store-review wall (AFT-039)', () => {
  let world: StoreReviewWorld;

  beforeAll(async () => {
    world = await startStoreReviewWorld();
    const { raw, real, review } = world;
    await raw.payRateRule.create({
      data: {
        classCentavos: 6_500,
        includedStudents: 4,
        extraStudentCentavos: 800,
        minimumNotMetCentavos: 2_500,
        commissionPercent: 10,
        effectiveFrom: new Date('2001-01-01'),
      },
    });
    const { classTypeId } = await raw.session.findUniqueOrThrow({
      where: { id: real.sessionId },
      select: { classTypeId: true },
    });
    // One ended class each in the real Branch: the reviewer's first.
    const teaches = async (trainerId: string, startsAt: Date) =>
      raw.session.create({
        data: {
          branchId: real.branchId,
          classTypeId,
          trainerStaffMemberId: trainerId,
          startsAt,
          endsAt: new Date(startsAt.getTime() + hour),
          capacity: 8,
          bookingsAtWindowClose: 1,
          minimumBookingsCheckCompletedAt: startsAt,
        },
      });
    await teaches(review.trainerId, new Date('2026-09-02T12:00:00.000Z'));
    await teaches(real.trainerId, new Date('2026-09-03T12:00:00.000Z'));
    // Her September draft, written before the release.
    await raw.payStatement.create({
      data: {
        id: randomUUID(),
        staffMemberId: review.trainerId,
        month: september,
        periodStart: september,
        periodEnd: october,
        totalCentavos: 6_500,
      },
    });
  });

  afterAll(async () => {
    await world?.stop();
  });

  const draftSeptember = () =>
    createPrismaPayStatements(world.prisma, {
      now: () => new Date('2026-10-01T15:00:00.000Z'),
      factsOfMonth: (from, until, staffMemberId) =>
        trainerMonthFacts(world.prisma, from, until, staffMemberId),
    }).draftMonth(september);

  const liveStatements = (staffMemberId: string) =>
    world.raw.payStatement.findMany({
      where: { staffMemberId, deletedAt: null },
      select: { id: true, totalCentavos: true, updatedAt: true },
    });

  it('drafts the real Trainers and leaves a reviewer’s draft alone, every hour', async () => {
    const before = await liveStatements(world.review.trainerId);

    // The worker's own scope: the real studio.
    await expect(world.as('real', draftSeptember)).resolves.toEqual({
      drafted: 1,
    });
    await expect(world.as('real', draftSeptember)).resolves.toEqual({
      drafted: 1,
    });

    await expect(liveStatements(world.real.trainerId)).resolves.toHaveLength(1);
    await expect(liveStatements(world.review.trainerId)).resolves.toEqual(
      before,
    );
  });

  // The REL-016 reviewer Client booked real classes too. The minimum-bookings
  // sweep (also the Administrator and the front desk) cancels in the real
  // scope and must still return her class to her own Plan and commit.
  it('cancels a real class below minimum with a pre-wall reviewer Booking in it', async () => {
    const { raw, prisma, real, review } = world;
    const session = await raw.session.findUniqueOrThrow({
      where: { id: real.sessionId },
      select: { id: true, branchId: true, startsAt: true },
    });
    const booking = await raw.booking.create({
      data: {
        sessionId: session.id,
        clientId: review.clientId,
        subscriptionId: review.subscriptionId,
        createdByAccountId: review.accountId,
      },
    });
    // The Booking spent one class of her Plan.
    await raw.subscription.update({
      where: { id: review.subscriptionId },
      data: { remainingClassAllowance: { decrement: 1 } },
    });
    const allowance = () =>
      raw.subscription
        .findUniqueOrThrow({
          where: { id: review.subscriptionId },
          select: { remainingClassAllowance: true },
        })
        .then((row) => row.remainingClassAllowance);
    const before = await allowance();

    await world.as('real', () =>
      prisma.$transaction((transaction) =>
        cancelBelowMinimum(
          transaction,
          {
            ...session,
            classType: { name: 'Reformer' },
            trainer: { account: null },
            bookings: [
              {
                id: booking.id,
                clientId: review.clientId,
                subscriptionId: review.subscriptionId,
                client: { account: { id: review.accountId } },
              },
            ],
            waitlistEntries: [],
          },
          {
            now: new Date(),
            minimumBookings: 2,
            recordNotification,
          },
        ),
      ),
    );

    await expect(allowance()).resolves.toBe(before + 1);
    await expect(
      raw.session.findUniqueOrThrow({
        where: { id: session.id },
        select: { state: true },
      }),
    ).resolves.toEqual({ state: 'CANCELLED' });
  });

  it('moves a pre-wall reviewer Booking’s consumption on a real reschedule', async () => {
    const { raw, prisma, real, review } = world;
    const { classTypeId } = await raw.session.findUniqueOrThrow({
      where: { id: real.sessionId },
      select: { classTypeId: true },
    });
    const booking = async (startsAt: Date) =>
      raw.booking.create({
        data: {
          sessionId: (
            await raw.session.create({
              data: {
                branchId: real.branchId,
                classTypeId,
                trainerStaffMemberId: real.trainerId,
                startsAt,
                endsAt: new Date(startsAt.getTime() + hour),
                capacity: 8,
              },
            })
          ).id,
          clientId: review.clientId,
          subscriptionId: review.subscriptionId,
          createdByAccountId: review.accountId,
        },
      });
    const from = await booking(new Date('2026-09-20T12:00:00.000Z'));
    const consumption = await raw.allowanceAdjustment.create({
      data: {
        clientId: review.clientId,
        subscriptionId: review.subscriptionId,
        bookingId: from.id,
        reason: 'CONSUMPTION',
        classes: -1,
        authorAccountId: review.accountId,
      },
    });
    const to = await booking(new Date('2026-09-21T12:00:00.000Z'));

    await world.as('real', () =>
      prisma.$transaction((transaction) =>
        moveConsumptionToBooking(transaction, {
          fromBookingId: from.id,
          toBookingId: to.id,
        }),
      ),
    );

    await expect(
      raw.allowanceAdjustment.findUniqueOrThrow({
        where: { id: consumption.id },
        select: { bookingId: true },
      }),
    ).resolves.toEqual({ bookingId: to.id });
  });

  it('fills the Assistant’s search with real Clients only', async () => {
    const { raw, prisma, real, review } = world;
    // The reviewer sorts first, so she would take the only slot.
    await raw.client.update({
      where: { id: review.clientId },
      data: { name: 'Ana Aaa' },
    });
    await raw.client.update({
      where: { id: real.clientId },
      data: { name: 'Ana Bbb' },
    });

    const found = await world.as('real', () =>
      createAssistantClientRepository(prisma).searchClients({
        query: 'Ana',
        limit: 1,
      }),
    );

    expect(found.map((client) => client.id)).toEqual([real.clientId]);
  });
});
