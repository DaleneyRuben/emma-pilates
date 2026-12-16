import { randomUUID } from 'node:crypto';
import { createPrismaCatalogAdministration } from '../../../booking/administration/prisma-catalog-administration';
import { createPrismaScheduleBatch } from '../../../booking/administration/prisma-schedule-batch';
import { createPrismaEvaluationCommands } from '../../../booking/evaluations/prisma-evaluation-commands';
import {
  fictitiousClients,
  reviewBranch,
  reviewClassCapacity,
  reviewClassMinutes,
  reviewClassStarts,
  reviewEvaluationHours,
  reviewWeekdays,
} from '../../../booking/store-review/review-studio';
import { staffMemberPrincipal } from '../../../system-identity/authentication/acting-principals';
import type { AuthenticatedPrincipal } from '../../../system-identity/authentication/resolve-authenticated-principal';
import { boliviaDate } from '../../../time/bolivia-time';
import { classTypes } from '../android-test-studio/studio-catalog';
import type { ScriptContext } from '../../run-script';
import { createMarkedAccount, existingReviewer } from './review-accounts';

// AFT-039: the hidden Branch, made once and found again on every rerun. At
// most one exists (a partial unique index); an archived one comes back.
export const ensureReviewBranch = async (
  context: ScriptContext,
): Promise<string> => {
  const { prisma, now } = context;
  const existing = await prisma.branch.findFirst({
    where: { storeReview: true },
    select: { id: true, archivedAt: true },
  });
  if (existing !== null) {
    if (existing.archivedAt !== null) {
      await prisma.branch.update({
        where: { id: existing.id },
        data: { archivedAt: null },
      });
    }
    context.log('store_review_branch', { action: 'exists' });
    return existing.id;
  }
  const created = await prisma.branch.create({
    data: { ...reviewBranch, storeReview: true, createdAt: now() },
    select: { id: true },
  });
  context.log('store_review_branch', { action: 'create' });
  return created.id;
};

// The studio's Class Types, or the ones it opens with when none exist yet.
const reviewClassTypes = async (
  context: ScriptContext,
  administrator: AuthenticatedPrincipal,
): Promise<string[]> => {
  const { prisma, now } = context;
  const active = await prisma.classType.findMany({
    where: { archivedAt: null },
    orderBy: [{ name: 'asc' }, { id: 'asc' }],
    select: { id: true },
  });
  if (active.length > 0) return active.map((row) => row.id);
  const catalog = createPrismaCatalogAdministration(prisma, { now });
  const ids: string[] = [];
  for (const type of classTypes) {
    ids.push((await catalog.createClassType(type, administrator)).id);
  }
  return ids;
};

const clockOf = (time: Date): string => time.toISOString().slice(11, 16);

// Published like «Publicar semana» on the admin web, through the same
// command: open-ended weekly series for the review Trainer from today.
export const ensureReviewSchedule = async (
  context: ScriptContext,
  input: {
    branchId: string;
    trainerId: string;
    administrator: AuthenticatedPrincipal;
  },
): Promise<void> => {
  const { prisma, now } = context;
  const today = boliviaDate(now());
  const running = await prisma.sessionSchedule.findMany({
    where: {
      branchId: input.branchId,
      OR: [{ effectiveUntil: null }, { effectiveUntil: { gt: today } }],
    },
    select: { weekday: true, startsAtLocal: true },
  });
  const taken = new Set(
    running.map((row) => `${row.weekday} ${clockOf(row.startsAtLocal)}`),
  );
  const typeIds = await reviewClassTypes(context, input.administrator);
  const schedule = createPrismaScheduleBatch(prisma, { now });
  let created = 0;
  for (const [index, startsAtLocal] of reviewClassStarts.entries()) {
    const rows = reviewWeekdays
      .filter((weekday) => !taken.has(`${weekday} ${startsAtLocal}`))
      .map((weekday) => ({
        weekday,
        startsAtLocal,
        durationMinutes: reviewClassMinutes,
      }));
    if (rows.length === 0) continue;
    await schedule.createSchedules(
      {
        branchId: input.branchId,
        classTypeId: typeIds[index % typeIds.length],
        trainerStaffMemberId: input.trainerId,
        capacity: reviewClassCapacity,
        effectiveFrom: today,
        effectiveUntil: null,
        rows,
      },
      input.administrator,
    );
    created += rows.length;
  }
  context.log('store_review_schedule', { created });
};

// The Nutritionist publishes her own availability (EVL-001); the seed does
// it as her, through the same command.
export const ensureReviewAvailability = async (
  context: ScriptContext,
  input: { branchId: string; nutritionistId: string },
): Promise<void> => {
  const { prisma, now } = context;
  const today = boliviaDate(now());
  const covered = await prisma.availabilityBlock.findMany({
    where: {
      nutritionistStaffMemberId: input.nutritionistId,
      branchId: input.branchId,
      OR: [{ effectiveUntil: null }, { effectiveUntil: { gt: today } }],
    },
    select: { weekday: true },
  });
  const missing = reviewWeekdays.filter(
    (weekday) => !covered.some((block) => block.weekday === weekday),
  );
  const principal = await staffMemberPrincipal(
    prisma,
    input.nutritionistId,
    'nutritionist',
  );
  const evaluations = createPrismaEvaluationCommands(prisma, { now });
  for (const weekday of missing) {
    await evaluations.createAvailabilityBlock(
      {
        branchId: input.branchId,
        weekday,
        ...reviewEvaluationHours,
        effectiveFrom: today,
      },
      principal,
      randomUUID(),
    );
  }
  context.log('store_review_availability', { created: missing.length });
};

export const ensureFictitiousClients = async (
  context: ScriptContext,
): Promise<void> => {
  let created = 0;
  for (const person of fictitiousClients) {
    const existing = await existingReviewer(
      context.prisma,
      person.email,
      'client',
    );
    if (existing !== null) continue;
    await createMarkedAccount(context.prisma, {
      ...person,
      kind: 'client',
      passwordHash: null,
      now: context.now(),
    });
    created += 1;
  }
  context.log('store_review_fictitious_clients', { created });
};
