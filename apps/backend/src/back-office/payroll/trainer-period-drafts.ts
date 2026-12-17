import type { PrismaClient } from '../../generated/prisma/client';
import { boliviaDate } from '../../time/bolivia-time';
import { withdrawDraft } from './pay-statement-drafts';
import { civilText, type PayPeriod } from './pay-period';
import {
  trainerPeriodsBetween,
  withMonthlyFromCreation,
} from './trainer-pay-periods';
import {
  redraftTrainerStatement,
  type TrainerFactsOfPeriod,
} from './trainer-statement-redraft';

const keyOf = (period: PayPeriod) =>
  `${civilText(period.from)}..${civilText(period.until)}`;

// The parts of a period no approved statement pays yet: a day the
// Administrator already paid apart (ADR-0109's Día · Semana · Rango) is
// never drafted again, and the days around it are.
export const unpaidPartsOf = (
  period: PayPeriod,
  approved: PayPeriod[],
): PayPeriod[] => {
  const parts: PayPeriod[] = [];
  let cursor = period.from;
  for (const paid of [...approved].sort(
    (a, b) => a.from.getTime() - b.from.getTime(),
  )) {
    if (paid.until <= cursor || paid.from >= period.until) continue;
    if (paid.from > cursor) parts.push({ from: cursor, until: paid.from });
    if (paid.until > cursor) cursor = paid.until;
  }
  if (cursor < period.until) parts.push({ from: cursor, until: period.until });
  return parts;
};

// AFT-027 (follow-ups 339 and 339a): each Trainer is drafted by her own
// periods, daily, weekly, per quincena or monthly, the days a change leaves
// as one short statement. Every draft of hers in the window that is not one
// of those periods (an old month, a range drafted by hand) is withdrawn;
// approved statements are never touched.
export const draftTrainerPeriods = async (
  prisma: PrismaClient,
  input: {
    window: PayPeriod;
    now: Date;
    factsOfPeriod: TrainerFactsOfPeriod;
  },
): Promise<{ drafted: number }> => {
  const today = boliviaDate(input.now);
  const rows = await prisma.staffPayPeriod.findMany({
    where: {
      deletedAt: null,
      staffMember: { role: 'TRAINER', deletedAt: null },
    },
    select: {
      staffMemberId: true,
      period: true,
      effectiveFrom: true,
      createdAt: true,
    },
  });
  // Every live Trainer, whether or not a row covers her from the start.
  const trainers = await prisma.staffMember.findMany({
    where: { role: 'TRAINER', deletedAt: null },
    select: { id: true, createdAt: true },
  });
  let drafted = 0;
  for (const { id: staffMemberId, createdAt } of trainers) {
    const periods = trainerPeriodsBetween(
      withMonthlyFromCreation(
        rows.filter((row) => row.staffMemberId === staffMemberId),
        createdAt,
      ),
      input.window.from,
      input.window.until,
    ).filter((period) => period.from <= today);
    const live = await prisma.payStatement.findMany({
      where: {
        staffMemberId,
        deletedAt: null,
        evaluationId: null,
        periodStart: {
          lt: periods.at(-1)?.until ?? input.window.until,
        },
        periodEnd: { gt: periods[0]?.from ?? input.window.from },
      },
      select: { id: true, state: true, periodStart: true, periodEnd: true },
    });
    const approved = live
      .filter((row) => row.state === 'APPROVED')
      .map((row) => ({ from: row.periodStart, until: row.periodEnd }));
    const parts = periods.flatMap((period) => unpaidPartsOf(period, approved));
    const kept = new Set(parts.map(keyOf));
    for (const row of live) {
      const key = keyOf({ from: row.periodStart, until: row.periodEnd });
      if (row.state === 'DRAFT' && !kept.has(key)) {
        await withdrawDraft(prisma, row.id, input.now);
      }
    }
    for (const part of parts) {
      const outcome = await redraftTrainerStatement(prisma, {
        staffMemberId,
        period: part,
        now: input.now,
        factsOfPeriod: input.factsOfPeriod,
      });
      if (outcome === 'drafted') drafted += 1;
    }
  }
  return { drafted };
};
