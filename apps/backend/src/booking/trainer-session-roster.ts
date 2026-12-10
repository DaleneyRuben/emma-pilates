import type { ClientPhotoRef } from './client/client-photo-of';
import type { AuthenticatedPrincipal } from '../system-identity/authentication/resolve-authenticated-principal';
import { BookingAccessDeniedError } from './commands/create-booking';

export type TrainerSessionRoster = {
  sessionId: string;
  trainerStaffMemberId: string;
  classTypeName: string;
  branchName: string;
  startsAt: Date;
  endsAt: Date;
  capacity: number;
  bookings: {
    bookingId: string;
    clientName: string;
    clientPhoto: ClientPhotoRef;
    attendanceOutcome: 'attended' | 'no_show' | null;
    /** Her n-th class: 1 for a first class (E6 B). */
    classNumber: number;
    // The front desk marked «Llegó» (staff usability 3.1).
    arrived: boolean;
  }[];
};

export type TrainerSessionRosterResult = Omit<
  TrainerSessionRoster,
  'trainerStaffMemberId'
>;

type LoadTrainerSessionRosterDependencies = {
  principal: AuthenticatedPrincipal;
  findRoster(sessionId: string): Promise<TrainerSessionRoster | null>;
};

export const loadTrainerSessionRoster = async (
  input: { sessionId: string },
  dependencies: LoadTrainerSessionRosterDependencies,
): Promise<TrainerSessionRosterResult> => {
  if (
    dependencies.principal.identity.kind !== 'staff' ||
    dependencies.principal.identity.role !== 'trainer'
  ) {
    throw new BookingAccessDeniedError();
  }

  const roster = await dependencies.findRoster(input.sessionId);
  if (
    roster === null ||
    roster.trainerStaffMemberId !==
      dependencies.principal.identity.staffMemberId
  ) {
    throw new BookingAccessDeniedError();
  }

  return {
    sessionId: roster.sessionId,
    classTypeName: roster.classTypeName,
    branchName: roster.branchName,
    startsAt: roster.startsAt,
    endsAt: roster.endsAt,
    capacity: roster.capacity,
    bookings: roster.bookings,
  };
};
