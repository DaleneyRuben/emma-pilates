import type { PrismaClient } from '../../generated/prisma/client';
import { boliviaDate } from '../../time/bolivia-time';
import { withdrawDraft } from './pay-statement-drafts';
import { civilText, type PayPeriod } from './pay-period';
import { lineKinds, trainerLineKinds } from './pay-statement-rows';
import { readFormerTrainers } from './role-changes';
import {
  trainerPeriodsBetween,
  withMonthlyFromCreation,
} from './trainer-pay-periods';
import {
  redraftTrainerStatement,
  type TrainerFactsOfPeriod,
} from './trainer-statement-redraft';

const classLineKinds = [...trainerLineKinds, lineKinds.attendance_pending];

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

const upTo = (until: Date | null, period: PayPeriod): PayPeriod[] => {
  if (until === null || period.until <= until) return [period];
  return period.from >= until ? [] : [{ from: period.from, until }];
};

// A month of her new Role drafted over days she taught gives way to them. No
// rule says yet what a month shared by two Roles pays (audit V03-02).
const makeRoomForClasses = async (
  prisma: PrismaClient,
  input: {
    staffMemberId: string;
    parts: PayPeriod[];
    now: Date;
    factsOfPeriod: TrainerFactsOfPeriod;
  },
): Promise<void> => {
  for (const part of input.parts) {
    const { trainers } = await input.factsOfPeriod(
      part.from,
      part.until,
      input.staffMemberId,
    );
    const taught = trainers.some(
      (row) =>
        row.staffMemberId === input.staffMemberId &&
        row.sessions.length + row.firstPlans.length > 0,
    );
    if (!taught) continue;
    const drafts = await prisma.payStatement.findMany({
      where: {
        staffMemberId: input.staffMemberId,
        deletedAt: null,
        evaluationId: null,
        state: 'DRAFT',
        periodStart: { lt: part.until },
        periodEnd: { gt: part.from },
        lines: { none: { deletedAt: null, kind: { in: classLineKinds } } },
      },
      select: { id: true, periodStart: true, periodEnd: true },
    });
    for (const row of drafts) {
      const same = { from: row.periodStart, until: row.periodEnd };
      if (keyOf(same) !== keyOf(part)) {
        await withdrawDraft(prisma, row.id, input.now);
      }
    }
  }
};

const readKeptClasses = async (
  prisma: PrismaClient,
  window: PayPeriod,
  former: { id: string }[],
): Promise<string[]> => {
  if (former.length === 0) return [];
  const rows = await prisma.payStatement.findMany({
    where: {
      staffMemberId: { in: former.map(({ id }) => id) },
      deletedAt: null,
      evaluationId: null,
      periodStart: { lt: window.until },
      periodEnd: { gt: window.from },
      lines: { some: { deletedAt: null, kind: { in: classLineKinds } } },
    },
    select: { staffMemberId: true },
  });
  return [...new Set(rows.map((row) => row.staffMemberId))];
};

// AFT-027 (follow-ups 339 and 339a): each Trainer is drafted by her own
// periods, daily, weekly, per quincena or monthly, the days a change leaves
// as one short statement. Every draft of hers in the window that is not one
// of those periods (an old month, a range drafted by hand) is withdrawn;
// approved statements are never touched. Who has another Role now is drafted
// the same way up to the day she changed, and `kept` says whose classes are
// in the window: her new Role's month would take their place.
export const draftTrainerPeriods = async (
  prisma: PrismaClient,
  input: {
    window: PayPeriod;
    now: Date;
    factsOfPeriod: TrainerFactsOfPeriod;
  },
): Promise<{ drafted: number; kept: string[] }> => {
  const today = boliviaDate(input.now);
  const rows = await prisma.staffPayPeriod.findMany({
    where: { deletedAt: null, staffMember: { deletedAt: null } },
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
  const former = await readFormerTrainers(prisma);
  let drafted = 0;
  for (const { id: staffMemberId, createdAt, until } of [
    ...trainers.map((trainer) => ({ ...trainer, until: null })),
    ...former,
  ]) {
    const periods = trainerPeriodsBetween(
      withMonthlyFromCreation(
        rows.filter((row) => row.staffMemberId === staffMemberId),
        createdAt,
      ),
      input.window.from,
      input.window.until,
    )
      .filter((period) => period.from <= today)
      .flatMap((period) => upTo(until, period));
    if (until !== null && periods.length === 0) continue;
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
      select: {
        id: true,
        state: true,
        periodStart: true,
        periodEnd: true,
        lines: {
          where: { deletedAt: null, kind: { in: classLineKinds } },
          select: { id: true },
        },
      },
    });
    const approved = live
      .filter((row) => row.state === 'APPROVED')
      .map((row) => ({ from: row.periodStart, until: row.periodEnd }));
    const parts = periods.flatMap((period) => unpaidPartsOf(period, approved));
    const kept = new Set(parts.map(keyOf));
    for (const row of live) {
      const key = keyOf({ from: row.periodStart, until: row.periodEnd });
      // Her new Role's own month is not one of her periods as a Trainer.
      const hers = until === null || row.lines.length > 0;
      if (row.state === 'DRAFT' && !kept.has(key) && hers) {
        await withdrawDraft(prisma, row.id, input.now);
      }
    }
    if (until !== null) {
      await makeRoomForClasses(prisma, { ...input, staffMemberId, parts });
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
  return {
    drafted,
    kept: await readKeptClasses(prisma, input.window, former),
  };
};
