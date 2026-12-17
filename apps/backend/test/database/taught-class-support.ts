import { randomUUID } from 'node:crypto';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import type { EvaluationTestWorld } from './evaluation-test-support';

// A taught class of three (Bs 65) at 10:00 in La Paz on a civil date, with a
// Client the Trainer and the front desk both saw: from 2026-12-09 a class
// pays in full only once its Attendance is saved.
export const taughtClassOn = async (
  world: EvaluationTestWorld,
  trainerId: string,
  date: string,
): Promise<void> => {
  const prisma = world.prisma;
  const session = await prisma.session.create({
    data: {
      id: randomUUID(),
      branchId: deterministicId('branch:centro'),
      classTypeId: deterministicId('class-type:reformer'),
      trainerStaffMemberId: trainerId,
      startsAt: new Date(`${date}T14:00:00.000Z`),
      endsAt: new Date(`${date}T15:00:00.000Z`),
      capacity: 8,
      state: 'SCHEDULED',
      minimumBookingsCheckCompletedAt: new Date(`${date}T11:00:00.000Z`),
      bookingsAtWindowClose: 3,
    },
  });
  const account = await prisma.account.findFirstOrThrow({
    where: { email: 'lucia@example.com' },
    select: { id: true, clientId: true },
  });
  const subscription = await prisma.subscription.findFirstOrThrow({
    where: { clientId: account.clientId! },
  });
  const booking = await prisma.booking.create({
    data: {
      sessionId: session.id,
      clientId: account.clientId!,
      subscriptionId: subscription.id,
      createdByAccountId: account.id,
    },
  });
  const seen = new Date();
  await prisma.attendanceRecord.create({
    data: {
      bookingId: booking.id,
      outcome: 'ATTENDED',
      recordedByAccountId: account.id,
      recordedAt: seen,
    },
  });
  await prisma.bookingArrival.create({
    data: {
      bookingId: booking.id,
      recordedByAccountId: account.id,
      recordedAt: seen,
    },
  });
};
