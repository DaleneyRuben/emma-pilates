import { randomUUID } from 'node:crypto';
import type { PrismaClient } from '../../generated/prisma/client';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { addCivilDays, boliviaDate } from '../../time/bolivia-time';
import { netAllowanceClasses } from '../commands/net-allowance';
import { includedEvaluationDays } from '../evaluations/evaluation-offer';
import { createAllowanceAdjustmentCommand } from '../payments/allowance-adjustment-provider';
import { PaymentRuleError } from '../payments/payment-errors';
import { createPrismaCourtesyAccess } from '../payments/prisma-courtesy-access';

// AFT-039: every store-review Client always has classes to book. The
// reviewer holds the «Plan de cortesía» (REL-011); a fictitious Client holds
// a test Plan that includes an Evaluation, so the Nutritionist's agenda has
// people too. The courtesy grant's Payment is Bs 0, and a fictitious
// Client's test Plan has none; the wall keeps both out of every report.
export const reviewPlanDays = 90;
const lowClasses = 4;
const topUpClasses = 16;

type Holder = { clientId: string; fictitious: boolean };

const usableSubscription = (
  prisma: PrismaClient,
  clientId: string,
  today: Date,
) =>
  prisma.subscription.findFirst({
    where: {
      clientId,
      state: 'ACTIVE',
      startsOn: { lte: today },
      endsOn: { gte: today },
    },
    orderBy: [{ endsOn: 'desc' }, { id: 'asc' }],
    select: {
      id: true,
      remainingClassAllowance: true,
      allowanceAdjustments: {
        where: { deletedAt: null },
        select: { classes: true },
      },
    },
  });

// A visible Plan of 90 days or more includes an Evaluation (NUT-003); the
// test Plan is a Subscription to it without a Payment.
const testPlan = (prisma: PrismaClient) =>
  prisma.plan.findFirst({
    where: {
      hiddenAt: null,
      priceCentavos: { gt: 0 },
      durationDays: { gte: includedEvaluationDays },
    },
    orderBy: [{ classAllowance: 'desc' }, { id: 'asc' }],
    select: { id: true, name: true, durationDays: true, classAllowance: true },
  });

const startPlan = async (
  prisma: PrismaClient,
  holder: Holder,
  input: { now: Date; administrator: AuthenticatedPrincipal },
): Promise<'test_plan' | 'courtesy' | 'blocked'> => {
  const today = boliviaDate(input.now);
  const plan = holder.fictitious ? await testPlan(prisma) : null;
  if (plan !== null) {
    await prisma.subscription.create({
      data: {
        clientId: holder.clientId,
        planId: plan.id,
        planNameSnapshot: plan.name,
        durationDaysSnapshot: plan.durationDays,
        originalClassAllowance: plan.classAllowance,
        remainingClassAllowance: plan.classAllowance,
        startsOn: today,
        endsOn: addCivilDays(today, plan.durationDays - 1),
        activatedAt: input.now,
      },
    });
    return 'test_plan';
  }
  try {
    await createPrismaCourtesyAccess(prisma, { now: () => input.now }).grant(
      {
        clientId: holder.clientId,
        endsOn: addCivilDays(today, reviewPlanDays),
      },
      input.administrator,
      randomUUID(),
    );
    return 'courtesy';
  } catch (error) {
    // A purchase the reviewer started (an open Intent, a receipt nobody
    // decides) blocks a new grant; the classes come back once it ends.
    if (error instanceof PaymentRuleError) return 'blocked';
    throw error;
  }
};

// Starts a Plan when none is in force, and adds classes when few are left.
export const keepClasses = async (
  prisma: PrismaClient,
  holder: Holder,
  input: { now: Date; administrator: AuthenticatedPrincipal },
): Promise<'kept' | 'topped_up' | 'test_plan' | 'courtesy' | 'blocked'> => {
  const current = await usableSubscription(
    prisma,
    holder.clientId,
    boliviaDate(input.now),
  );
  if (current === null) return startPlan(prisma, holder, input);
  const classes =
    current.remainingClassAllowance +
    netAllowanceClasses(current.allowanceAdjustments);
  if (classes >= lowClasses) return 'kept';
  await createAllowanceAdjustmentCommand(prisma, () => input.now)(
    { clientId: holder.clientId, classes: topUpClasses, reason: 'courtesy' },
    input.administrator,
  );
  return 'topped_up';
};
