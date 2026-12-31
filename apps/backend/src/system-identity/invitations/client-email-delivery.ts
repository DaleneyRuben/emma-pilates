import type { AuthenticatedPrincipal } from '../authentication/resolve-authenticated-principal';
import {
  ClientInvitationNotFoundError,
  requireAssistant,
  type ClientInvitationDependencies,
} from './client-invitations';

/**
 * Walkthrough n.º 2 (RW-clientas-ficha-correo-rebotado) and audit V09-6
 * (owner, 2026-12-31): whether an email to this Client hard-bounced, so her
 * file says «El correo rebotó». It covers every Client: a staff invitation,
 * her own registration, and an active Account.
 */
export const readClientEmailDelivery = async (
  command: { clientId: string },
  principal: AuthenticatedPrincipal,
  dependencies: ClientInvitationDependencies,
): Promise<{
  clientId: string;
  email: string;
  bounced: boolean;
  bouncedAt: Date | null;
}> => {
  requireAssistant(principal);
  return dependencies.unitOfWork.execute(async (transaction) => {
    const email = await transaction.findClientEmail(command.clientId);
    if (email === null) throw new ClientInvitationNotFoundError();
    const bouncedAt = await transaction.emailBouncedAt(email);
    return {
      clientId: command.clientId,
      email,
      bounced: bouncedAt !== null,
      bouncedAt,
    };
  });
};
