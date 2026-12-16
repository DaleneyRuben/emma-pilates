import { randomUUID } from 'node:crypto';
import { keepStoreReviewStudio } from '../../booking/store-review/review-upkeep';
import {
  courtesyAccessPlan,
  legacyCourtesyPlanName,
} from '../../booking/payments/courtesy-access';
import { PaymentRuleError } from '../../booking/payments/payment-errors';
import { createPrismaCourtesyAccess } from '../../booking/payments/prisma-courtesy-access';
import { runInStoreReviewScope } from '../../database/store-review-scope';
import { activeAdministrator } from '../../system-identity/authentication/acting-principals';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { addCivilDays, boliviaDate } from '../../time/bolivia-time';
import type { ScriptContext, ScriptDefinition } from '../run-script';
import {
  assignOnlyTo,
  existingReviewer,
  prepareReviewer,
  type ReviewerKind,
} from './store-review/review-accounts';
import {
  ensureFictitiousClients,
  ensureReviewAvailability,
  ensureReviewBranch,
  ensureReviewSchedule,
} from './store-review/review-setup';

// REL-016, AFT-039: everything Apple's and Google's reviewers need, in one
// run: the hidden «Sede Revisión» Branch, the review Client with the
// «Plan de cortesía», the review Trainer with a weekly schedule and the review
// Nutritionist with weekly availability (both assigned to that Branch only),
// and fictitious Clients who fill the agenda. Every Account is marked
// store_review, so none of it reaches a real Client, the admin web, or a
// report. A rerun (Force rerun) renews the passwords and changes nothing
// else; the worker's daily upkeep keeps the agenda two weeks ahead.
const defaultEmails: Record<ReviewerKind, string> = {
  client: 'revision-tiendas@emmapilatesstudio.com',
  trainer: 'revision-staff@emmapilatesstudio.com',
  nutritionist: 'revision-nutricion@emmapilatesstudio.com',
};
const defaultTermDays = 90;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const civilPattern = /^\d{4}-\d{2}-\d{2}$/;
const kinds: ReviewerKind[] = ['client', 'trainer', 'nutritionist'];

const emailParam = (value: unknown, fallback: string): string => {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !emailPattern.test(value.trim())) {
    throw new Error('email_invalid');
  }
  return value.trim().toLowerCase();
};

const endsOnParam = (value: unknown, now: Date): Date => {
  if (value === undefined) {
    return addCivilDays(boliviaDate(now), defaultTermDays);
  }
  if (typeof value !== 'string' || !civilPattern.test(value)) {
    throw new Error('ends_on_invalid');
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) throw new Error('ends_on_invalid');
  return date;
};

// A grant made before 2026-11-22 keeps «Acceso de prueba» on the reviewer's
// Inicio and Mi plan until it ends, and App Review reads «prueba» as a
// trial. Only this marked Account's Subscription snapshot changes, never a
// Client's; the hidden Plan is renamed as any grant would rename it, and the
// Payment keeps its snapshot, which the database never lets change.
const renameLegacyCourtesy = async (
  context: ScriptContext,
  email: string,
): Promise<void> => {
  const { prisma } = context;
  const { clientId } = await prisma.account.findFirstOrThrow({
    where: { email, deletedAt: null },
    select: { clientId: true },
  });
  const legacy = {
    clientId: clientId!,
    planNameSnapshot: legacyCourtesyPlanName,
  };
  const data = { planNameSnapshot: courtesyAccessPlan.name };
  const [subscriptions] = await prisma.$transaction([
    prisma.subscription.updateMany({ where: legacy, data }),
    prisma.plan.updateMany({
      where: {
        name: legacyCourtesyPlanName,
        priceCentavos: 0,
        hiddenAt: { not: null },
      },
      data: { name: courtesyAccessPlan.name },
    }),
  ]);
  context.log('store_review_plan_renamed', {
    email,
    subscriptions: subscriptions.count,
  });
};

const grantCourtesyPlan = async (
  context: ScriptContext,
  input: { email: string; endsOn: Date; administrator: AuthenticatedPrincipal },
): Promise<void> => {
  const account = await context.prisma.account.findFirstOrThrow({
    where: { email: input.email, deletedAt: null },
    select: { clientId: true },
  });
  try {
    await createPrismaCourtesyAccess(context.prisma, {
      now: context.now,
    }).grant(
      { clientId: account.clientId!, endsOn: input.endsOn },
      input.administrator,
      randomUUID(),
    );
    context.log('store_review_plan_granted', {
      email: input.email,
      endsOn: input.endsOn.toISOString().slice(0, 10),
    });
  } catch (error) {
    if (
      !(error instanceof PaymentRuleError) ||
      error.code !== 'subscription_not_expired'
    ) {
      throw error;
    }
    context.log('store_review_plan_already_active', { email: input.email });
  }
};

const prepareStudio = async (context: ScriptContext): Promise<void> => {
  const emails = {
    client: emailParam(context.params.clientEmail, defaultEmails.client),
    trainer: emailParam(context.params.trainerEmail, defaultEmails.trainer),
    nutritionist: emailParam(
      context.params.nutritionistEmail,
      defaultEmails.nutritionist,
    ),
  };
  if (new Set(Object.values(emails)).size !== kinds.length) {
    throw new Error('emails_equal');
  }
  const endsOn = endsOnParam(context.params.endsOn, context.now());
  const existing = new Map<ReviewerKind, { id: string } | null>();
  for (const kind of kinds) {
    existing.set(
      kind,
      await existingReviewer(context.prisma, emails[kind], kind),
    );
  }
  const administrator = await activeAdministrator(context.prisma);
  if (administrator === null) throw new Error('administrator_missing');

  if (context.dryRun) {
    context.log('store_review_dry_run', {
      branch:
        (await context.prisma.branch.count({ where: { storeReview: true } })) >
        0
          ? 'exists'
          : 'create',
      ...Object.fromEntries(
        kinds.map((kind) => [kind, existing.get(kind) ? 'renew' : 'create']),
      ),
      endsOn: endsOn.toISOString().slice(0, 10),
    });
    return;
  }

  const branchId = await ensureReviewBranch(context);
  for (const kind of kinds) {
    await prepareReviewer(context, {
      email: emails[kind],
      kind,
      existing: existing.get(kind) ?? null,
    });
  }
  const trainerId = await assignOnlyTo(context, emails.trainer, branchId);
  const nutritionistId = await assignOnlyTo(
    context,
    emails.nutritionist,
    branchId,
  );
  await renameLegacyCourtesy(context, emails.client);
  await grantCourtesyPlan(context, {
    email: emails.client,
    endsOn,
    administrator,
  });
  await ensureReviewSchedule(context, { branchId, trainerId, administrator });
  await ensureReviewAvailability(context, { branchId, nutritionistId });
  await ensureFictitiousClients(context);
  context.log(
    'store_review_agenda',
    await keepStoreReviewStudio(context.prisma, { now: context.now }),
  );
};

export const storeReviewAccounts: ScriptDefinition = {
  // AFT-039: the seed works on both sides of the store-review wall.
  run: (context) => runInStoreReviewScope('all', () => prepareStudio(context)),
};
