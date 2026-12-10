import { EvaluationRuleError } from './evaluation-errors';

// BG-5, owner decision OQ-10 (b, 2026-12-10): «Asistió» is stored apart from
// «Faltó». «Faltó» stays the no_show state, so 1.5.0's no-show route and every
// reader of that state keep working; «Asistió» is attended_at on a booked row.
export type EvaluationAttendance = 'attended' | 'no_show' | null;

type StoredState = 'BOOKED' | 'CANCELLED' | 'NO_SHOW';

export const attendanceOf = (row: {
  state: StoredState;
  attendedAt: Date | null;
}): EvaluationAttendance => {
  if (row.state === 'NO_SHOW') return 'no_show';
  return row.state === 'BOOKED' && row.attendedAt !== null ? 'attended' : null;
};

export const attendanceWrite = (
  attendance: EvaluationAttendance,
  now: Date,
): { state: 'BOOKED' | 'NO_SHOW'; attendedAt: Date | null } => {
  if (attendance === 'no_show') return { state: 'NO_SHOW', attendedAt: null };
  return {
    state: 'BOOKED',
    attendedAt: attendance === 'attended' ? now : null,
  };
};

// From the start time on, with no time limit. A cancelled Evaluation, or a
// released one waiting for another slot, had no appointment to attend.
export const assertAttendanceMarkable = (
  evaluation: {
    state: StoredState;
    slotReleasedAt: Date | null;
    startsAt: Date;
  },
  now: Date,
): void => {
  if (evaluation.state === 'CANCELLED' || evaluation.slotReleasedAt !== null) {
    throw new EvaluationRuleError(
      'evaluation_not_booked',
      'The Evaluation is not booked',
    );
  }
  if (now < evaluation.startsAt) {
    throw new EvaluationRuleError(
      'evaluation_started',
      'The Evaluation has not started',
    );
  }
};
