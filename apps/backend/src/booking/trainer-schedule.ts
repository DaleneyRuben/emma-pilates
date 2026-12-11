import type { AuthenticatedPrincipal } from '../system-identity/authentication/resolve-authenticated-principal';
import { BookingAccessDeniedError } from './commands/create-booking';
import type { SessionCancellation } from './sessions/session-cancellation';

export type TrainerScheduleSession = {
  sessionId: string;
  classTypeName: string;
  branchName: string;
  startsAt: Date;
  endsAt: Date;
  capacity: number;
  bookedCount: number;
  /** Who is coming, in booking order, by initials only. */
  attendeeInitials: string[];
  cancellation: SessionCancellation | null;
  /** BG-4: ended, someone booked, and no Attendance saved yet. */
  attendancePending: boolean;
};

type ListTrainerScheduleDependencies = {
  principal: AuthenticatedPrincipal;
  findSessions(input: {
    trainerStaffMemberId: string;
    on: Date;
    includeCancelled: boolean;
  }): Promise<TrainerScheduleSession[]>;
};

const requireTrainer = (principal: AuthenticatedPrincipal): string => {
  if (
    principal.identity.kind !== 'staff' ||
    principal.identity.role !== 'trainer'
  ) {
    throw new BookingAccessDeniedError();
  }
  return principal.identity.staffMemberId;
};

export const listTrainerSchedule = async (
  input: { on: Date; includeCancelled: boolean },
  dependencies: ListTrainerScheduleDependencies,
): Promise<TrainerScheduleSession[]> => {
  return dependencies.findSessions({
    trainerStaffMemberId: requireTrainer(dependencies.principal),
    on: input.on,
    includeCancelled: input.includeCancelled,
  });
};

// BG-4 «Pendiente de ayer»: the Trainer's earlier classes still without
// Attendance.
export const listTrainerPendingAttendance = async (dependencies: {
  principal: AuthenticatedPrincipal;
  findPending(input: {
    trainerStaffMemberId: string;
  }): Promise<TrainerScheduleSession[]>;
}): Promise<TrainerScheduleSession[]> =>
  dependencies.findPending({
    trainerStaffMemberId: requireTrainer(dependencies.principal),
  });
