import {
  auditActorOf,
  type AuditActor,
} from '../../../system-identity/authentication/audit-actor';
import type { AuthenticatedPrincipal } from '../../../system-identity/authentication/resolve-authenticated-principal';
import { requireAdministrator } from '../../administration/administration-errors';
import { BookingAccessDeniedError } from '../../commands/create-booking';
import { normalizeObservationReason } from './observation-errors';
import type { SubmittedRegularization } from './prisma-regularization';

type Decision = { paymentId: string; actor: AuditActor; now: Date };

export type RegularizationGateway = {
  submit: (input: {
    paymentId: string;
    imageAssetId: string;
    principal: AuthenticatedPrincipal;
    now: Date;
  }) => Promise<SubmittedRegularization>;
  approve: (input: Decision) => Promise<void>;
  reject: (input: Decision & { reason: string }) => Promise<void>;
};

// Booking ADR-0015: only the Client who owns the observed Payment sends a new
// receipt for it.
export const submitRegularization = (
  command: { paymentId: string; imageAssetId: string },
  principal: AuthenticatedPrincipal,
  dependencies: { gateway: RegularizationGateway; now: Date },
): Promise<SubmittedRegularization> => {
  if (principal.identity.kind !== 'client') {
    throw new BookingAccessDeniedError();
  }
  return dependencies.gateway.submit({
    ...command,
    principal,
    now: dependencies.now,
  });
};

// The Administrator decides it, as she decides any transfer; a rejection
// needs the reason the Client reads.
export const decideRegularization = async (
  command:
    | { paymentId: string; decision: 'approved' }
    | { paymentId: string; decision: 'rejected'; reason: string },
  principal: AuthenticatedPrincipal,
  dependencies: { gateway: RegularizationGateway; now: Date },
): Promise<void> => {
  requireAdministrator(principal);
  const decision = {
    paymentId: command.paymentId,
    actor: auditActorOf(principal),
    now: dependencies.now,
  };
  if (command.decision === 'approved') {
    await dependencies.gateway.approve(decision);
    return;
  }
  await dependencies.gateway.reject({
    ...decision,
    reason: normalizeObservationReason(command.reason),
  });
};
