import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { BackOfficeError } from '../back-office-errors';

// An Assistant works her own Branches' cash; an Administrator any Branch's.
// Every other Role, the Coordinator included (ADR-0102), is denied.
export const requireCashRole = (principal: AuthenticatedPrincipal): void => {
  const { identity } = principal;
  if (
    identity.kind !== 'staff' ||
    (identity.role !== 'assistant' && identity.role !== 'administrator')
  ) {
    throw new BackOfficeError('back_office_access_denied');
  }
};

export const requireCashCloser = (
  principal: AuthenticatedPrincipal,
  branchId: string,
): void => {
  requireCashRole(principal);
  const { identity } = principal;
  if (
    identity.kind === 'staff' &&
    identity.role === 'assistant' &&
    !identity.branchIds.includes(branchId)
  ) {
    throw new BackOfficeError('branch_not_assigned');
  }
};
