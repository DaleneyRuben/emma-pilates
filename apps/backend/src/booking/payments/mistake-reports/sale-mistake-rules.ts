import type { AuthenticatedPrincipal } from '../../../system-identity/authentication/resolve-authenticated-principal';
import { AdministrationError } from '../../administration/administration-errors';

export type ReportedSale = {
  submittedByAccountId: string;
  state: 'pending' | 'confirmed' | 'rejected' | 'voided';
  // A live report already exists.
  reported: boolean;
};

// Staff usability 3.7 (owner, 2026-12-05): whoever sold it (the Assistant,
// the Coordinator, or the Administrator) tells administration a sale is
// wrong, with a reason. One live report per sale; voiding stays on the web.
// The sale's seller or any Administrator; the reason is no one else's.
export const requireSellerOrAdministrator = (
  principal: AuthenticatedPrincipal,
  sale: { submittedByAccountId: string },
): void => {
  const { identity } = principal;
  const seller =
    identity.kind === 'staff' &&
    (identity.role === 'assistant' ||
      identity.role === 'coordinator' ||
      identity.role === 'administrator') &&
    (identity.role === 'administrator' ||
      sale.submittedByAccountId === principal.accountId);
  if (!seller) throw new AdministrationError('administration_access_denied');
};

export const reportChange = (
  principal: AuthenticatedPrincipal,
  sale: ReportedSale,
  reason: unknown,
): { change: 'report' | 'nothing'; reason: string } => {
  requireSellerOrAdministrator(principal, sale);
  const text = typeof reason === 'string' ? reason.trim() : '';
  if (text.length < 1 || text.length > 500) {
    throw new AdministrationError('sale_mistake_invalid');
  }
  if (sale.state === 'voided' || sale.state === 'rejected') {
    throw new AdministrationError('sale_mistake_closed');
  }
  return { change: sale.reported ? 'nothing' : 'report', reason: text };
};
