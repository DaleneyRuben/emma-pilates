import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { BookingAccessDeniedError } from '../commands/create-booking';
import { PaymentRuleError } from './payment-errors';

export const requireDeskRole = (principal: AuthenticatedPrincipal): void => {
  if (
    principal.identity.kind !== 'staff' ||
    (principal.identity.role !== 'assistant' &&
      principal.identity.role !== 'coordinator' &&
      principal.identity.role !== 'administrator')
  ) {
    throw new BookingAccessDeniedError();
  }
};

// Staff usability 3.3 (owner, 2026-12-05): the Coordinator sells at any
// Branch, into that day's caja; she still sees no totals. An Assistant sells
// at her own Branches.
export const requireDeskSeller = (
  principal: AuthenticatedPrincipal,
  branchId: string,
): void => {
  requireDeskRole(principal);
  if (
    principal.identity.kind === 'staff' &&
    principal.identity.role === 'assistant' &&
    !principal.identity.branchIds.includes(branchId)
  ) {
    throw new PaymentRuleError(
      'branch_not_assigned',
      'Branch is not assigned to this Staff Member',
    );
  }
};
