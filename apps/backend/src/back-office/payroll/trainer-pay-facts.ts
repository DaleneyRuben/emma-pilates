import type { PrismaClient } from '../../generated/prisma/client';
import { boliviaDate, boliviaInstant } from '../../time/bolivia-time';
import { readFirstPlans } from './first-plans';
import type {
  SessionAttendance,
  TrainerFirstPlan,
  TrainerPayRates,
  TrainerPaySession,
} from './trainer-pay';

export type TrainerMonthFacts = {
  rates: TrainerPayRates;
  trainers: {
    staffMemberId: string;
    sessions: TrainerPaySession[];
    firstPlans: TrainerFirstPlan[];
  }[];
};

const cancellationCause = (
  cause:
    | 'ZERO_BOOKINGS'
    | 'NO_SUBSTITUTE_TRAINER'
    | 'SCHEDULE_CHANGED'
    | 'MINIMUM_NOT_MET'
    | 'SCHEDULE_PAUSED'
    | null,
): string | null => (cause === 'MINIMUM_NOT_MET' ? 'minimum_not_met' : cause);

type Rule = {
  effectiveFrom: Date;
  classCentavos: number;
  includedStudents: number;
  extraStudentCentavos: number;
  minimumNotMetCentavos: number;
  commissionPercent: number;
  nobodyAttendedPercent: number | null;
};

// The rule in force on a civil day; `rules` run newest first.
const ruleOn = (rules: Rule[], day: Date): Rule | null =>
  rules.find((rule) => rule.effectiveFrom.getTime() <= day.getTime()) ?? null;

const ratesOf = (rule: Rule): TrainerPayRates => ({
  classCentavos: rule.classCentavos,
  includedStudents: rule.includedStudents,
  extraStudentCentavos: rule.extraStudentCentavos,
  minimumNotMetCentavos: rule.minimumNotMetCentavos,
  commissionPercent: rule.commissionPercent,
  nobodyAttendedPercent: rule.nobodyAttendedPercent,
});

const reviewAnswers = {
  someone_attended: 'someone_attended',
  nobody_attended: 'nobody_attended',
} as const;

// Staff usability scenario 6: what the Trainer saved, what the front desk
// saw arrive, and the live attendance review's answer, if any.
const attendanceOf = (session: {
  bookings: {
    attendanceRecord: { outcome: 'ATTENDED' | 'NO_SHOW' } | null;
    arrivals: unknown[];
  }[];
  attendanceReviews: { answer: string | null }[];
}): SessionAttendance => {
  const review = session.attendanceReviews[0] ?? null;
  return {
    saved: session.bookings.some(
      (booking) => booking.attendanceRecord !== null,
    ),
    booked: session.bookings.length,
    attended: session.bookings.filter(
      (booking) => booking.attendanceRecord?.outcome === 'ATTENDED',
    ).length,
    arrived: session.bookings.filter((booking) => booking.arrivals.length > 0)
      .length,
    review:
      review === null
        ? null
        : review.answer === null
          ? 'open'
          : reviewAnswers[review.answer as keyof typeof reviewAnswers],
  };
};

// Booking owns Sessions and Payments. Back Office asks for them here and
// never writes those tables (ADR-0103). A taught class needs its window-close
// snapshot and its Minimum Bookings check (a class whose check never ran was
// never confirmed, decision §19.19); a minimum_not_met cancellation pays
// instead. The commission is
// the first real Plan of a Client the Trainer brought (never a single class,
// and never again after a voided first one). The month is cut in Bolivia.
// With a Staff Member, only her classes and commissions (one Trainer's
// redraft after her Attendance changes).
export const trainerMonthFacts = async (
  prisma: PrismaClient,
  from: Date,
  until: Date,
  staffMemberId?: string,
): Promise<TrainerMonthFacts> => {
  const window = {
    from: boliviaInstant(from, 0),
    until: boliviaInstant(until, 0),
  };
  const [rules, sessions, brought, firsts] = await Promise.all([
    prisma.payRateRule.findMany({ orderBy: { effectiveFrom: 'desc' } }),
    prisma.session.findMany({
      where: {
        startsAt: { gte: window.from, lt: window.until },
        ...(staffMemberId === undefined
          ? {}
          : { trainerStaffMemberId: staffMemberId }),
        // Whatever her Role is now: a class she gave is paid (audit V03-02).
        trainer: { deletedAt: null },
        OR: [
          {
            state: 'SCHEDULED',
            bookingsAtWindowClose: { not: null },
            minimumBookingsCheckCompletedAt: { not: null },
          },
          { state: 'CANCELLED', cancellationCause: 'MINIMUM_NOT_MET' },
        ],
      },
      select: {
        trainerStaffMemberId: true,
        bookingsAtWindowClose: true,
        cancellationCause: true,
        startsAt: true,
        endsAt: true,
        branch: { select: { name: true } },
        classType: { select: { name: true } },
        bookings: {
          where: { state: 'BOOKED' },
          select: {
            attendanceRecord: { select: { outcome: true } },
            arrivals: { where: { deletedAt: null }, select: { id: true } },
          },
        },
        attendanceReviews: {
          where: { deletedAt: null },
          select: { answer: true },
        },
      },
      orderBy: { startsAt: 'asc' },
    }),
    prisma.clientAcquisition.findMany({
      where: {
        deletedAt: null,
        channel: 'TRAINER',
        referrerStaffMemberId:
          staffMemberId === undefined ? { not: null } : staffMemberId,
      },
      select: { clientId: true, referrerStaffMemberId: true },
    }),
    readFirstPlans(prisma),
  ]);
  const rate = ruleOn(rules, from);
  if (rate === null) {
    throw new Error('pay_rate_rule_missing');
  }

  const trainerOfClient = new Map(
    brought.map((row) => [row.clientId, row.referrerStaffMemberId as string]),
  );
  const byTrainer = new Map<
    string,
    { sessions: TrainerPaySession[]; firstPlans: TrainerFirstPlan[] }
  >();
  const trainer = (id: string) => {
    const existing = byTrainer.get(id);
    if (existing !== undefined) return existing;
    const created = { sessions: [], firstPlans: [] };
    byTrainer.set(id, created);
    return created;
  };
  for (const session of sessions) {
    trainer(session.trainerStaffMemberId).sessions.push({
      bookingsAtWindowClose: session.bookingsAtWindowClose,
      cancellationCause: cancellationCause(session.cancellationCause),
      startsAt: session.startsAt,
      endsAt: session.endsAt,
      branchName: session.branch.name,
      classTypeName: session.classType.name,
      rates: ratesOf(ruleOn(rules, boliviaDate(session.startsAt)) ?? rate),
      attendance: attendanceOf(session),
    });
  }
  for (const [clientId, first] of firsts) {
    if (first.decidedAt < window.from || first.decidedAt >= window.until) {
      continue;
    }
    const staffMemberId = trainerOfClient.get(clientId);
    if (staffMemberId === undefined) continue;
    trainer(staffMemberId).firstPlans.push({
      clientName: first.clientName,
      planName: first.planName,
      amountDueCentavos: first.amountDueCentavos,
    });
  }

  return {
    rates: ratesOf(rate),
    trainers: [...byTrainer].map(([staffMemberId, facts]) => ({
      staffMemberId,
      ...facts,
    })),
  };
};
