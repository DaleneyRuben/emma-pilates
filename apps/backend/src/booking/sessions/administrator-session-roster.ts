import type { ClientPhotoRef } from '../client/client-photo-of';
import { AdministrationError } from '../administration/administration-errors';
import { runsOperations, worksAtBranch } from '../staff-access';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';

export type AdministratorSessionRoster = {
  sessionId: string;
  branchId: string;
  bookings: {
    bookingId: string;
    clientId: string;
    clientName: string;
    clientPhoto: ClientPhotoRef;
    attendanceOutcome: 'attended' | 'no_show' | null;
    classNumber: number;
    founder: boolean;
    // The Assistant's live «Llegó», null until she taps it.
    arrivedAt: Date | null;
  }[];
  waitlist: {
    waitlistEntryId: string;
    clientId: string;
    clientName: string;
    clientPhoto: ClientPhotoRef;
    position: number;
  }[];
};

export type FindAdministratorSessionRoster = (
  sessionId: string,
) => Promise<AdministratorSessionRoster | null>;

// WEB-039 / ADR-0108: Horario's class panel shows who booked a Session and
// who waits for it to the people who run the schedule. Names, her class
// number and the founder mark (W1): no plan, no amount. Staff usability 3.1
// (owner, 2026-12-05): the Assistant reads it too, for a class at her Branch,
// to mark «Llegó».
const isAssistant = (principal: AuthenticatedPrincipal): boolean =>
  principal.identity.kind === 'staff' &&
  principal.identity.role === 'assistant';

export const loadAdministratorSessionRoster = async (
  sessionId: string,
  principal: AuthenticatedPrincipal,
  findRoster: FindAdministratorSessionRoster,
): Promise<AdministratorSessionRoster> => {
  if (!runsOperations(principal) && !isAssistant(principal)) {
    throw new AdministrationError('administration_access_denied');
  }
  const roster = await findRoster(sessionId);
  if (roster === null) throw new AdministrationError('session_not_found');
  if (
    principal.identity.kind !== 'staff' ||
    !worksAtBranch(principal.identity, roster.branchId)
  ) {
    throw new AdministrationError('administration_access_denied');
  }
  return roster;
};
