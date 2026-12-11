import { createPrismaPayStatements } from '../../src/back-office/payroll/prisma-pay-statements';
import {
  trainerMonthFacts,
  type TrainerMonthFacts,
} from '../../src/back-office/payroll/trainer-pay-facts';
import { PrismaBookingCommands } from '../../src/booking/commands/prisma-booking-commands';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import type { AuthenticatedPrincipal } from '../../src/system-identity/authentication/resolve-authenticated-principal';
import type { EvaluationTestWorld } from './evaluation-test-support';

export const emmaId = deterministicId('staff-member:emma');
const minute = 60_000;

// One Booking of Lucía in Emma's Reformer class at Centro.
export const emmaClassAt = async (
  world: EvaluationTestWorld,
  startsAt: Date,
) => {
  const account = await world.prisma.account.findFirstOrThrow({
    where: { email: 'lucia@example.com' },
    select: { id: true, clientId: true },
  });
  const subscription = await world.prisma.subscription.findFirstOrThrow({
    where: { clientId: account.clientId! },
  });
  const session = await world.prisma.session.create({
    data: {
      branchId: deterministicId('branch:centro'),
      classTypeId: deterministicId('class-type:reformer'),
      trainerStaffMemberId: emmaId,
      startsAt,
      endsAt: new Date(startsAt.getTime() + 50 * minute),
      capacity: 8,
      minimumBookingsCheckCompletedAt: startsAt,
      bookingsAtWindowClose: 1,
    },
  });
  const booking = await world.prisma.booking.create({
    data: {
      sessionId: session.id,
      clientId: account.clientId!,
      subscriptionId: subscription.id,
      createdByAccountId: account.id,
    },
  });
  return { session, booking };
};

export const payStatementsAt = (
  world: EvaluationTestWorld,
  now: Date,
  factsOfMonth?: (
    from: Date,
    until: Date,
    staffMemberId?: string,
  ) => Promise<TrainerMonthFacts>,
) =>
  createPrismaPayStatements(world.prisma, {
    now: () => now,
    factsOfMonth:
      factsOfMonth ??
      ((from, until, staffMemberId) =>
        trainerMonthFacts(world.prisma, from, until, staffMemberId)),
  });

export const saveAttended = (
  world: EvaluationTestWorld,
  now: Date,
  trainer: AuthenticatedPrincipal,
  sessionId: string,
  bookingId: string,
) =>
  new PrismaBookingCommands(
    world.prisma,
    () => now,
    recordNotification,
  ).recordAttendance(
    { sessionId, outcomes: [{ bookingId, outcome: 'attended' }] },
    trainer,
  );
