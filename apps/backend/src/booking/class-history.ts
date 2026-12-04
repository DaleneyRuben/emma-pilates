import type { StaffPhotoRef } from './staff/photo/staff-photo-of';
import type { AuthenticatedPrincipal } from '../system-identity/authentication/resolve-authenticated-principal';
import { BookingAccessDeniedError } from './commands/create-booking';

export type ClassHistoryEntry = {
  bookingId: string;
  sessionId: string;
  classTypeName: string;
  trainerName: string;
  trainerPhoto: StaffPhotoRef;
  branchName: string;
  startsAt: Date;
  endsAt: Date;
  /** Item 11: whether she came; `absent` only reaches an app that asks for no-shows. */
  outcome: 'attended' | 'absent';
};

type ClassHistoryDependencies = {
  findClassHistory(
    clientId: string,
    options: { includeAbsences: boolean },
  ): Promise<ClassHistoryEntry[]>;
};

export const listClassHistory = (
  principal: AuthenticatedPrincipal,
  dependencies: ClassHistoryDependencies,
  { includeAbsences }: { includeAbsences: boolean } = {
    includeAbsences: false,
  },
): Promise<ClassHistoryEntry[]> => {
  if (principal.identity.kind !== 'client') {
    throw new BookingAccessDeniedError();
  }

  return dependencies.findClassHistory(principal.identity.clientId, {
    includeAbsences,
  });
};
