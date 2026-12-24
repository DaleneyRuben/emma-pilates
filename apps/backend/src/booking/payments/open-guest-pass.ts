import { withClosedDays } from '../studio-closures/plan-with-closed-days';
import type { Prisma } from '../../generated/prisma/client';
import {
  PaymentMethod,
  PaymentState,
  SubscriptionState,
} from '../../generated/prisma/client';
import { addCivilDays, boliviaDate } from '../../time/bolivia-time';
import { recordAllowanceAdjustment } from './allowance-adjustments';
import { readMonthlyInvites } from './monthly-invites';

type Transaction = Prisma.TransactionClient;

const details = {
  guest_pass_monthly_limit:
    'The host has no invitation left this calendar month',
  guest_pass_already_used: 'A Guest Pass is once in a lifetime',
} as const;

export type GuestPassCode = keyof typeof details;

export class GuestPassError extends Error {
  readonly status = 409;

  constructor(readonly code: GuestPassCode) {
    super(details[code]);
    this.name = 'GuestPassError';
  }
}

export const guestPassProblem = (
  error: unknown,
): { code: GuestPassCode; detail: string; status: number } | null =>
  error instanceof GuestPassError
    ? { code: error.code, detail: error.message, status: error.status }
    : null;

const passPlan = {
  name: 'Pase de invitada',
  classAllowance: 1,
  durationDays: 30,
  priceCentavos: 0,
} as const;

// The hidden one-class Plan a Guest Pass spends. Like Courtesy Access it is
// created on first use, so it survives the production reset without a seed.
const findOrCreatePassPlan = async (transaction: Transaction, now: Date) => {
  const select = {
    id: true,
    name: true,
    durationDays: true,
    classAllowance: true,
  } as const;
  const existing = await transaction.plan.findFirst({
    where: { name: passPlan.name, priceCentavos: 0, hiddenAt: { not: null } },
    select,
  });
  if (existing !== null) return existing;
  return transaction.plan.create({
    data: { ...passPlan, displayOrder: 0, hiddenAt: now },
    select,
  });
};

// BKM-014: registering with a Client's code opens one Guest Pass. One more
// than the host may give in a La Paz month is refused, and so is a second
// pass for the same friend. The class is a courtesy adjustment on a
// hidden Subscription, so it is never a first Plan.
const lockHost = (transaction: Transaction, hostClientId: string) =>
  transaction.$queryRaw`
    SELECT id FROM booking.clients
    WHERE id = ${hostClientId}::uuid
    FOR UPDATE`;

export const openGuestPass = async (
  transaction: Transaction,
  input: {
    hostClientId: string;
    friendClientId: string;
    authorAccountId: string;
    now: Date;
    /**
     * When a friend whose class waited registered: `readWaitingInvitations`
     * says her invitation counts, so her month is not asked again.
     */
    registeredAt?: Date;
  },
): Promise<{ id: string }> => {
  // Two verifications of the same host must not both spend the month.
  await lockHost(transaction, input.hostClientId);
  if (input.registeredAt === undefined) {
    const { left } = await readMonthlyInvites(transaction, {
      hostClientId: input.hostClientId,
      at: input.now,
      friendClientId: input.friendClientId,
    });
    if (left === 0) throw new GuestPassError('guest_pass_monthly_limit');
  }

  const plan = await findOrCreatePassPlan(transaction, input.now);
  const today = boliviaDate(input.now);
  const payment = await transaction.payment.create({
    data: {
      clientId: input.friendClientId,
      planId: plan.id,
      planNameSnapshot: plan.name,
      durationDaysSnapshot: plan.durationDays,
      classAllowanceSnapshot: plan.classAllowance,
      planPriceCentavos: 0,
      creditAppliedCentavos: 0,
      amountDueCentavos: 0,
      startsOn: today,
      method: PaymentMethod.COURTESY,
      state: PaymentState.CONFIRMED,
      submittedByAccountId: input.authorAccountId,
      submittedAt: input.now,
      decidedByAccountId: input.authorAccountId,
      decidedAt: input.now,
      createdAt: input.now,
    },
    select: { id: true },
  });
  const closed = await withClosedDays(transaction, {
    startsOn: today,
    endsOn: addCivilDays(today, plan.durationDays - 1),
  });
  const subscription = await transaction.subscription.create({
    data: {
      clientId: input.friendClientId,
      planId: plan.id,
      paymentId: payment.id,
      planNameSnapshot: plan.name,
      durationDaysSnapshot: plan.durationDays,
      originalClassAllowance: plan.classAllowance,
      remainingClassAllowance: 0,
      startsOn: today,
      endsOn: closed.endsOn,
      studioClosureMoves: { create: closed.moves },
      state: SubscriptionState.ACTIVE,
      activatedAt: input.now,
    },
    select: { id: true },
  });
  await recordAllowanceAdjustment(transaction, {
    subscriptionId: subscription.id,
    clientId: input.friendClientId,
    classes: 1,
    reason: 'courtesy',
    author: { accountId: input.authorAccountId, role: null },
    now: input.now,
    correlationId: payment.id,
  });
  const pass = await transaction.guestPass.create({
    data: {
      hostClientId: input.hostClientId,
      friendClientId: input.friendClientId,
      courtesySubscriptionId: subscription.id,
      // The monthly limit reads it: the day of the invitation, not of the class.
      createdAt: input.registeredAt ?? input.now,
    },
    select: { id: true },
  });
  return pass;
};
