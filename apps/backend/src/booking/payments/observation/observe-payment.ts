import {
  auditActorOf,
  type AuditActor,
} from '../../../system-identity/authentication/audit-actor';
import type { AuthenticatedPrincipal } from '../../../system-identity/authentication/resolve-authenticated-principal';
import { requireAdministrator } from '../../administration/administration-errors';
import { normalizeObservationReason } from './observation-errors';

export type ObservedPayment = {
  paymentId: string;
  observationId: string;
  reason: string;
  observedAt: Date;
};

type Dependencies = {
  principal: AuthenticatedPrincipal;
  now: Date;
  observe: (input: {
    paymentId: string;
    reason: string;
    actor: AuditActor;
    now: Date;
  }) => Promise<ObservedPayment>;
};

// Booking ADR-0015: the Administrator observes a confirmed Plan transfer
// whose money did not reach the bank. Its Subscription is held until the
// Client regularizes it.
export const observePayment = async (
  command: { paymentId: string; reason: string },
  dependencies: Dependencies,
): Promise<ObservedPayment> => {
  requireAdministrator(dependencies.principal);
  const reason = normalizeObservationReason(command.reason);
  return dependencies.observe({
    paymentId: command.paymentId,
    reason,
    actor: auditActorOf(dependencies.principal),
    now: dependencies.now,
  });
};
