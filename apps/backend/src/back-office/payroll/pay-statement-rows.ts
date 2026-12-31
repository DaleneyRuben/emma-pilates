import type { Prisma } from '../../generated/prisma/client';
import { addCivilDays } from '../../time/bolivia-time';
import { payPeriodLabel } from './pay-period-label';

export const lineKinds = {
  class: 'CLASS',
  minimum_not_met: 'MINIMUM_NOT_MET',
  commission: 'COMMISSION',
  base: 'BASE',
  new_client: 'NEW_CLIENT',
  bonus: 'BONUS',
  evaluation: 'EVALUATION',
  attendance_pending: 'ATTENDANCE_PENDING',
  nobody_attended: 'NOBODY_ATTENDED',
  attendance_in_review: 'ATTENDANCE_IN_REVIEW',
} as const;

export type LineKind = keyof typeof lineKinds;

export type DraftLine = {
  kind: LineKind;
  detail: string;
  amountCentavos: number;
};

/** The lines only a Trainer's statement has. */
export const trainerLineKinds = [
  lineKinds.class,
  lineKinds.minimum_not_met,
  lineKinds.commission,
  lineKinds.nobody_attended,
  lineKinds.attendance_in_review,
];

/** A statement with some of them, whatever her Role is now. */
export const taughtLines = {
  deletedAt: null,
  kind: { in: trainerLineKinds },
} satisfies Prisma.PayStatementLineWhereInput;

/** The classes a Coordinator gave before she was one are not her month. */
export const notCoordinatorMonth = {
  OR: [
    { staffMember: { role: { not: 'COORDINATOR' } } },
    { lines: { some: taughtLines } },
  ],
} satisfies Prisma.PayStatementWhereInput;

/** A Trainer's, or the classes of who was one. */
export const ofTrainer = {
  OR: [{ staffMember: { role: 'TRAINER' } }, { lines: { some: taughtLines } }],
} satisfies Prisma.PayStatementWhereInput;

/**
 * The Role a statement pays. Hers now, unless its lines are the classes she
 * gave as a Trainer before she changed (audit V03-02).
 */
export const paidRoleOf = (statement: {
  staffMember: { role: string };
  lines?: { kind: string }[];
}): string =>
  statement.lines?.some(
    ({ kind }) =>
      (trainerLineKinds as string[]).includes(kind) ||
      (kind === lineKinds.attendance_pending &&
        statement.staffMember.role !== 'NUTRITIONIST'),
  ) === true
    ? 'TRAINER'
    : statement.staffMember.role;

const kindText = (kind: (typeof lineKinds)[LineKind]): LineKind =>
  (Object.entries(lineKinds).find(([, value]) => value === kind)?.[0] ??
    'class') as LineKind;

/**
 * The Coordinator's own reading leaves the renewal bonus out until the day it
 * is decided: a renewal or a void may still change it. The draft keeps it for
 * the Administrator, who approves from that day.
 */
export const withoutUndecidedBonus = <
  Row extends Omit<Parameters<typeof approvableOn>[0], 'lines'> & {
    state: string;
    totalCentavos: number;
    lines: { kind: string; amountCentavos: number }[];
  },
>(
  row: Row,
  today: Date,
): Row => {
  if (row.state === 'APPROVED' || approvableOn(row) <= today) return row;
  const undecided = row.lines
    .filter((line) => line.kind === lineKinds.bonus)
    .reduce((total, line) => total + line.amountCentavos, 0);
  return {
    ...row,
    totalCentavos: row.totalCentavos - undecided,
    lines: row.lines.filter((line) => line.kind !== lineKinds.bonus),
  };
};

export const statementSelect = {
  id: true,
  staffMemberId: true,
  month: true,
  periodStart: true,
  periodEnd: true,
  evaluationId: true,
  state: true,
  totalCentavos: true,
  salaryPaymentId: true,
  salaryPayment: { select: { amountCentavos: true } },
  staffMember: { select: { name: true, role: true } },
  lines: {
    where: { deletedAt: null },
    orderBy: { position: 'asc' as const },
    select: { kind: true, detail: true, amountCentavos: true },
  },
} satisfies Prisma.PayStatementSelect;

export type StatementRow = Prisma.PayStatementGetPayload<{
  select: typeof statementSelect;
}>;

// A period's pay is approved once it is over in Bolivia. The Coordinator's
// renewal bonus counts purchases up to 7 days after the month's last Plans
// end, so hers waits those 7 days too. The civil day it opens is shown on the
// admin web so «Aprobar» is never offered before it (finding 105). AFT-027:
// an Evaluation's statement is payable on its own day, as soon as it is held.
export const approvableOn = (statement: {
  periodStart?: Date;
  periodEnd: Date;
  evaluationId?: string | null;
  staffMember: { role: string };
  lines?: { kind: string }[];
}): Date => {
  if (
    statement.evaluationId !== undefined &&
    statement.evaluationId !== null &&
    statement.periodStart !== undefined
  ) {
    return statement.periodStart;
  }
  return paidRoleOf(statement) === 'COORDINATOR'
    ? addCivilDays(statement.periodEnd, 7)
    : statement.periodEnd;
};

// An Evaluation's statement holds one line, «mié 16 dic · Mariana Peña …»:
// its Client is read from that snapshot, never from Booking (ADR-0103).
export const evaluationClientOf = (row: {
  evaluationId: string | null;
  lines: { detail: string }[];
}): string | null =>
  row.evaluationId === null
    ? null
    : (row.lines[0]?.detail.split(' · ')[1] ?? null);

export const toView = (row: StatementRow) => ({
  id: row.id,
  staffMemberId: row.staffMemberId,
  staffMemberName: row.staffMember.name,
  month: row.month,
  periodStart: row.periodStart,
  periodEnd: row.periodEnd,
  evaluationId: row.evaluationId,
  periodLabel: payPeriodLabel({
    from: row.periodStart,
    until: row.periodEnd,
    evaluationClientName: evaluationClientOf(row),
  }),
  approvableOn: approvableOn(row),
  state: row.state === 'APPROVED' ? ('approved' as const) : ('draft' as const),
  totalCentavos: row.totalCentavos,
  salaryPaymentId: row.salaryPaymentId,
  // What she was paid, which the Administrator may set apart from the total
  // (owner, 2026-11-28); null until it is paid.
  paidAmountCentavos: row.salaryPayment?.amountCentavos ?? null,
  lines: row.lines.map((line) => ({
    kind: kindText(line.kind),
    detail: line.detail,
    amountCentavos: line.amountCentavos,
  })),
  ...unmarkedEvaluationsOf(row),
  ...classesWithoutAttendanceOf(row),
});

// Owner, 2026-12-10 («(b) Como la instructora»): a Nutritionist's Evaluations
// still unmarked are her attendance_pending lines. Only her statements say it.
const unmarkedEvaluationsOf = (
  row: StatementRow,
): { unmarkedEvaluations?: number } =>
  paidRoleOf(row) === 'NUTRITIONIST'
    ? {
        unmarkedEvaluations: row.lines.filter(
          (line) => line.kind === lineKinds.attendance_pending,
        ).length,
      }
    : {};

// Owner, round 4 (2026-12-10): a Trainer's classes still waiting for their
// Attendance are her Bs 0 attendance_pending lines. A class in review had it
// taken, so it is not counted (tester, round 4), though it still holds the
// approval and stays off her own statement: it has a count of its own
// (retest OBS22). Only her statements say them.
const classesWithoutAttendanceOf = (
  row: StatementRow,
): { classesWithoutAttendance?: number; classesInReview?: number } => {
  if (paidRoleOf(row) !== 'TRAINER') return {};
  const count = (kind: string) =>
    row.lines.filter((line) => line.kind === kind).length;
  return {
    classesWithoutAttendance: count(lineKinds.attendance_pending),
    classesInReview: count(lineKinds.attendance_in_review),
  };
};

// «Mis pagos» lists only what pays (owner, round 4): a Nutritionist's
// unmarked Evaluations and a Trainer's classes without Attendance stay out of
// her own statement and show as the count. The admin web keeps every line.
export const toOwnView = (stored: StatementRow, today: Date) => {
  const row = withoutUndecidedBonus(stored, today);
  const view = toView(row);
  const role = paidRoleOf(row);
  if (role !== 'NUTRITIONIST' && role !== 'TRAINER') return view;
  const lines = view.lines.filter(
    (line) =>
      line.kind !== 'attendance_pending' &&
      line.kind !== 'attendance_in_review',
  );
  if (role !== 'TRAINER') return { ...view, lines };
  // AFT-027 (E-M01q): «Falta guardar la asistencia de Reformer del mar 15
  // dic, 19:00»; the line reads «mar 15 dic · 19:00 · Centro · Reformer · …».
  const missingAttendance = view.lines
    .filter((line) => line.kind === 'attendance_pending')
    .map((line) => {
      const [day = '', time = '', , classType = ''] = line.detail.split(' · ');
      return { day, time, classType };
    });
  return { ...view, lines, missingAttendance };
};

// The draft is unchanged when it holds the same lines in the same order and
// the same total: the hourly re-draft then writes nothing.
export const sameLines = (
  existing: {
    totalCentavos: number;
    lines: { kind: string; detail: string; amountCentavos: number }[];
  },
  input: { totalCentavos: number; lines: DraftLine[] },
): boolean =>
  existing.totalCentavos === input.totalCentavos &&
  existing.lines.length === input.lines.length &&
  existing.lines.every(
    (line, index) =>
      line.kind === lineKinds[input.lines[index].kind] &&
      line.detail === input.lines[index].detail &&
      line.amountCentavos === input.lines[index].amountCentavos,
  );
