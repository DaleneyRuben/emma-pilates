import {
  bolivianosText,
  classPlaceText,
  studentsText,
  type ClassPlace,
} from './pay-line-detail';

// BKO-006 / decisions section 8. Money is centavos. The rates come from the
// PayRateRule in force; this function never stores them.

export type TrainerPayRates = {
  classCentavos: number;
  includedStudents: number;
  extraStudentCentavos: number;
  minimumNotMetCentavos: number;
  commissionPercent: number;
  // Null on rules from before Attendance counted for pay (2026-12-09).
  nobodyAttendedPercent?: number | null;
};

// What the Trainer and the front desk marked for a taught Session, and the
// Administrator's answer when they disagree (staff usability, scenario 6).
export type SessionAttendance = {
  saved: boolean;
  // Live Bookings; a class nobody holds a place in has no Attendance to take.
  booked?: number;
  attended: number;
  arrived: number;
  review: 'open' | 'someone_attended' | 'nobody_attended' | null;
};

export type TrainerPaySession = ClassPlace & {
  bookingsAtWindowClose: number | null;
  cancellationCause: string | null;
  // Absent on callers that never load it; such a class counts as ended.
  endsAt?: Date;
  // The rule in force on the Session's day; the statement's otherwise.
  rates?: TrainerPayRates;
  attendance?: SessionAttendance | null;
};

export type TrainerFirstPlan = {
  clientName: string;
  planName: string;
  amountDueCentavos: number;
};

export type TrainerPayLine = {
  kind:
    | 'class'
    | 'minimum_not_met'
    | 'commission'
    | 'attendance_pending'
    | 'nobody_attended'
    | 'attendance_in_review';
  detail: string;
  amountCentavos: number;
};

const classLine = (
  rates: TrainerPayRates,
  session: TrainerPaySession,
  students: number,
): TrainerPayLine => {
  const place = classPlaceText(session);
  const extra = Math.max(0, students - rates.includedStudents);
  const amountCentavos =
    rates.classCentavos + extra * rates.extraStudentCentavos;
  return {
    kind: 'class',
    detail:
      extra === 0
        ? `${place} · ${studentsText(students)}`
        : `${place} · ${studentsText(students)}, ${extra} extra`,
    amountCentavos,
  };
};

const halfLine = (
  percent: number,
  session: TrainerPaySession,
  taught: TrainerPayLine,
): TrainerPayLine => ({
  kind: 'nobody_attended',
  detail: `${classPlaceText(session)} · ${percent} % de ${bolivianosText(taught.amountCentavos)}`,
  amountCentavos: Math.round((taught.amountCentavos * percent) / 100),
});

const zeroLine = (
  kind: 'attendance_pending' | 'attendance_in_review',
  session: TrainerPaySession,
  why: string,
): TrainerPayLine => ({
  kind,
  detail: `${classPlaceText(session)} · ${why}`,
  amountCentavos: 0,
});

// Staff usability scenarios 2-6 (owner, 2026-12-05): unsaved attendance pays
// Bs 0 until saved, under any rule (BUG1, owner 2026-12-10: a class is paid
// or pending, never both); nobody attended (by the Trainer's word, or the
// Administrator's «No vino») pays the rule's share; the Trainer saw someone
// the front desk did not, «En revisión» until the Administrator answers.
// A rule from before 2026-12-09 has no share, so saved attendance pays the
// class, and so does one with nobody booked (the agenda never asks for it,
// as before); under the new rule one with nobody booked pays the share. The amount is still counted on the window-close Bookings.
const attendanceLine = (
  rates: TrainerPayRates,
  session: TrainerPaySession,
  taught: TrainerPayLine,
): TrainerPayLine => {
  const percent = rates.nobodyAttendedPercent ?? null;
  // Null when the caller did not load the attendance at all.
  const attendance = session.attendance ?? null;
  if (attendance === null) return taught;
  if (!attendance.saved) {
    // Review finding 1 (PR #447): nobody holds a live Booking, so there is
    // no Attendance to take and her agenda never asks. Never pending under
    // any rule; under the new one it is the «nobody attended» case.
    if (attendance.booked === 0) {
      return percent === null ? taught : halfLine(percent, session, taught);
    }
    return zeroLine('attendance_pending', session, 'Falta tomar asistencia');
  }
  if (percent === null) return taught;
  if (attendance.attended === 0) return halfLine(percent, session, taught);
  if (attendance.arrived > 0) return taught;
  if (attendance.review === 'someone_attended') return taught;
  if (attendance.review === 'nobody_attended') {
    return halfLine(percent, session, taught);
  }
  return zeroLine('attendance_in_review', session, 'En revisión');
};

export const trainerPay = (
  rates: TrainerPayRates,
  facts: {
    sessions: TrainerPaySession[];
    firstPlans: TrainerFirstPlan[];
    // The draft's clock. Without it every class counts as ended.
    now?: Date;
  },
): { lines: TrainerPayLine[]; totalCentavos: number } => {
  const lines: TrainerPayLine[] = [
    ...facts.sessions.flatMap((session): TrainerPayLine[] => {
      const sessionRates = session.rates ?? rates;
      if (session.cancellationCause === 'minimum_not_met') {
        // From 2026-12-09 it pays Bs 0 and leaves «Mis pagos» (owner).
        if (sessionRates.minimumNotMetCentavos === 0) return [];
        return [
          {
            kind: 'minimum_not_met',
            detail: classPlaceText(session),
            amountCentavos: sessionRates.minimumNotMetCentavos,
          },
        ];
      }
      if (session.bookingsAtWindowClose === null) return [];
      // Tester, round 4 (2026-12-10): a class that has not ended is neither
      // paid nor «sin asistencia» yet, the agenda's «ended» (endsAt <= now).
      if (
        facts.now !== undefined &&
        session.endsAt !== undefined &&
        session.endsAt > facts.now
      ) {
        return [];
      }
      const taught = classLine(
        sessionRates,
        session,
        session.bookingsAtWindowClose,
      );
      return [attendanceLine(sessionRates, session, taught)];
    }),
    ...facts.firstPlans.map((first): TrainerPayLine => ({
      kind: 'commission',
      detail: `${first.clientName} · ${first.planName} · ${rates.commissionPercent} % de ${bolivianosText(first.amountDueCentavos)}`,
      amountCentavos: Math.round(
        (first.amountDueCentavos * rates.commissionPercent) / 100,
      ),
    })),
  ];
  return {
    lines,
    totalCentavos: lines.reduce(
      (total, line) => total + line.amountCentavos,
      0,
    ),
  };
};
