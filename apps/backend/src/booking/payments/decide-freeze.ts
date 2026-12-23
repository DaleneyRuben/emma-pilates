import type { NewNotification } from '../../notifications/prisma-notification-store';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { civilDayMonth } from '../../time/list-moment';
import { runsOperations } from '../staff-access';
import { PaymentRuleError } from './payment-errors';

export class FreezeAccessDeniedError extends Error {
  readonly code = 'freeze_access_denied';

  constructor() {
    super('Freeze access is denied');
    this.name = 'FreezeAccessDeniedError';
  }
}

type RequestedFreeze = {
  id: string;
  clientAccountId: string;
  subscriptionId: string;
  state: 'requested' | 'approved' | 'refused' | 'withdrawn';
  startsOn: Date;
  endsOn: Date;
  /** The plan's end before this Freeze moves it. */
  planEndsOn: Date;
};

const dayMilliseconds = 86_400_000;
// BG-2 (board C19, replacing walkthrough finding 53's sentence): «Del 7 al
// 13 dic: tu plan ahora vence el 3 mar.», both months when the Freeze crosses
// one; never an ISO date. When it cancelled Bookings the plan's new end comes
// first and alone, since the lock screen shows only the first sentence
// (notification catalog).
const approvalMessage = (freeze: RequestedFreeze, cancelled: number) => {
  const days =
    Math.round(
      (freeze.endsOn.getTime() - freeze.startsOn.getTime()) / dayMilliseconds,
    ) + 1;
  const newEnd = civilDayMonth(
    new Date(freeze.planEndsOn.getTime() + days * dayMilliseconds),
  );
  if (cancelled > 0) {
    return `Tu plan ahora vence el ${newEnd}. ${cancelledSentence(cancelled)}`;
  }
  const range =
    days === 1
      ? `El ${civilDayMonth(freeze.startsOn)}`
      : freeze.startsOn.getUTCMonth() === freeze.endsOn.getUTCMonth()
        ? `Del ${freeze.startsOn.getUTCDate()} al ${civilDayMonth(freeze.endsOn)}`
        : `Del ${civilDayMonth(freeze.startsOn)} al ${civilDayMonth(freeze.endsOn)}`;
  return `${range}: tu plan ahora vence el ${newEnd}.`;
};

const cancelledSentence = (cancelled: number): string =>
  cancelled === 1
    ? 'Se canceló 1 reserva y la clase volvió a tu plan.'
    : `Se cancelaron ${cancelled} reservas y las clases volvieron a tu plan.`;

type DecideFreezeDependencies = {
  principal: AuthenticatedPrincipal;
  loadFreeze(freezeId: string): Promise<RequestedFreeze | null>;
  /** Answers how many Bookings it cancelled. */
  approve(input: {
    freezeId: string;
    decidedByAccountId: string;
    decidedAt: Date;
  }): Promise<number>;
  refuse(input: {
    freezeId: string;
    decidedByAccountId: string;
    decidedAt: Date;
    refusalReason: string | null;
  }): Promise<void>;
  record(notification: NewNotification): Promise<void>;
  now(): Date;
};

// A Freeze moves no money: the Administrator and the Coordinator decide it
// (ADR-0108).
const requireOperations = (principal: AuthenticatedPrincipal): void => {
  if (!runsOperations(principal)) throw new FreezeAccessDeniedError();
};

export const decideFreeze = async (
  command: {
    freezeId: string;
    decision: 'approved' | 'refused';
    refusalReason?: string;
  },
  dependencies: DecideFreezeDependencies,
): Promise<{ state: 'approved' | 'refused' }> => {
  requireOperations(dependencies.principal);
  const freeze = await dependencies.loadFreeze(command.freezeId);
  if (freeze === null) throw new FreezeAccessDeniedError();
  if (freeze.state !== 'requested') {
    throw new PaymentRuleError(
      'freeze_already_decided',
      'Esta pausa ya fue decidida.',
    );
  }
  const decidedAt = dependencies.now();
  const input = {
    freezeId: freeze.id,
    decidedByAccountId: dependencies.principal.accountId,
    decidedAt,
  };
  const refusalReason = command.refusalReason ?? null;
  let cancelled = 0;
  if (command.decision === 'approved') {
    cancelled = await dependencies.approve(input);
  } else await dependencies.refuse({ ...input, refusalReason });

  const approved = command.decision === 'approved';
  await dependencies.record({
    accountId: freeze.clientAccountId,
    category: 'subscription_payment',
    type: approved ? 'freeze_approved' : 'freeze_refused',
    businessEventKey: `freeze-decided:${freeze.id}`,
    title: approved ? 'Pausa aprobada' : 'Pausa rechazada',
    message: approved
      ? approvalMessage(freeze, cancelled)
      : refusalReason === null
        ? 'Tu solicitud de pausa fue rechazada.'
        : `Tu solicitud de pausa fue rechazada. Motivo: ${refusalReason}`,
    destination: { type: 'subscription', id: freeze.subscriptionId },
    occurredAt: decidedAt,
  });
  return { state: command.decision };
};
