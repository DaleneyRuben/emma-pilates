import type { PrismaClient } from '../../generated/prisma/client';
import { boliviaDate } from '../../time/bolivia-time';
import { BackOfficeError } from '../back-office-errors';
import {
  replaceDraft,
  withdrawEmptyTrainerDraft,
  type DraftOutcome,
} from './pay-statement-drafts';
import type { PayPeriod } from './pay-period';
import { lineKinds, trainerLineKinds } from './pay-statement-rows';
import { trainerPay } from './trainer-pay';
import { trainerMonthFacts, type TrainerMonthFacts } from './trainer-pay-facts';

export type TrainerFactsOfPeriod = (
  from: Date,
  until: Date,
  staffMemberId?: string,
) => Promise<TrainerMonthFacts>;

// Tester, round 4 (2026-12-10): «N clases sin asistencia» follows her
// Attendance at once, not at the next hourly draft. The Trainer's open (draft)
// statement covering `day` is redrafted the way the worker drafts it; an
// approved one is never touched, and none is created here (the worker does).
export const redraftOpenTrainerStatement = async (
  prisma: PrismaClient,
  input: {
    staffMemberId: string;
    day: Date;
    now: Date;
    factsOfPeriod?: TrainerFactsOfPeriod;
  },
): Promise<DraftOutcome | 'none'> => {
  const open = await prisma.payStatement.findFirst({
    where: {
      staffMemberId: input.staffMemberId,
      state: 'DRAFT',
      deletedAt: null,
      periodStart: { lte: input.day },
      periodEnd: { gt: input.day },
      evaluationId: null,
      OR: [
        { staffMember: { role: 'TRAINER' } },
        // Another Role now: her classes, one still without its Attendance
        // included.
        {
          lines: {
            some: {
              deletedAt: null,
              kind: { in: [...trainerLineKinds, lineKinds.attendance_pending] },
            },
          },
        },
      ],
    },
    select: { periodStart: true, periodEnd: true },
  });
  if (open === null) return 'none';
  return redraftTrainerStatement(prisma, {
    staffMemberId: input.staffMemberId,
    period: { from: open.periodStart, until: open.periodEnd },
    now: input.now,
    factsOfPeriod: input.factsOfPeriod,
  });
};

// One Trainer's draft of exactly this period, redrafted the way the worker
// drafts it: an approved one is never touched, and the draft keeps its id.
export const redraftTrainerStatement = async (
  prisma: PrismaClient,
  input: {
    staffMemberId: string;
    period: PayPeriod;
    now: Date;
    factsOfPeriod?: TrainerFactsOfPeriod;
  },
): Promise<DraftOutcome> => {
  const { period } = input;
  const factsOf: TrainerFactsOfPeriod =
    input.factsOfPeriod ??
    ((from, until, staffMemberId) =>
      trainerMonthFacts(prisma, from, until, staffMemberId));
  const facts = await factsOf(period.from, period.until, input.staffMemberId);
  const trainer = facts.trainers.find(
    (row) => row.staffMemberId === input.staffMemberId,
  ) ?? { sessions: [], firstPlans: [] };
  const pay = trainerPay(facts.rates, { ...trainer, now: input.now });
  if (pay.lines.length === 0) {
    await withdrawEmptyTrainerDraft(prisma, {
      staffMemberId: input.staffMemberId,
      period,
      now: input.now,
    });
    return 'drafted';
  }
  return prisma
    .$transaction((transaction) =>
      replaceDraft(transaction, {
        staffMemberId: input.staffMemberId,
        period,
        mode: 'worker',
        lines: pay.lines,
        totalCentavos: pay.totalCentavos,
        now: input.now,
      }),
    )
    .catch((error: unknown) => {
      if (
        error instanceof BackOfficeError &&
        error.code === 'pay_statement_period_overlaps'
      ) {
        return 'skipped' as const;
      }
      throw error;
    });
};

// Booking calls this right after it commits a change to a taught class's
// Attendance: the Trainer's save, a front-desk arrival, or the
// Administrator's review answer. The change is already saved, so a failed
// redraft never fails it; the hourly worker redrafts the statement anyway.
export const redraftTrainerPayOfSession = async (
  prisma: PrismaClient,
  sessionId: string,
  now: Date,
): Promise<void> => {
  try {
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      select: { trainerStaffMemberId: true, startsAt: true },
    });
    if (session === null) return;
    await redraftOpenTrainerStatement(prisma, {
      staffMemberId: session.trainerStaffMemberId,
      day: boliviaDate(session.startsAt),
      now,
    });
  } catch {
    // The hourly trainer_pay_draft job is the backstop.
  }
};
