import { civilListDate } from './pay-line-detail';
import type { DraftLine } from './pay-statement-rows';

export type SalariedPay = { lines: DraftLine[]; totalCentavos: number };

export type PaidEvaluation = {
  day: Date;
  clientName: string;
  // Booking's mark: «Asistió», «Faltó», or null while unmarked.
  attendance: 'attended' | 'no_show' | null;
};

const totalOf = (lines: DraftLine[]): SalariedPay => ({
  lines,
  totalCentavos: lines.reduce((total, line) => total + line.amountCentavos, 0),
});

// Owner, 2026-11-28 (staff payments): the Assistant's month is the monthly
// salary set for it.
export const assistantPay = (monthlyCentavos: number): SalariedPay =>
  totalOf([
    { kind: 'base', detail: 'Sueldo mensual', amountCentavos: monthlyCentavos },
  ]);

// One line per Evaluation of the month, the day and the Client as their
// snapshot; an Evaluation she missed without notice is paid too (Cambio 8).
// Owner, 2026-12-10 («(b) Como la instructora»): one she has not marked
// «Asistió» or «Faltó» pays Bs 0 as attendance_pending, which holds the
// statement's approval like a Trainer's class waiting for its Attendance.
export const nutritionistPay = (
  perEvaluationCentavos: number,
  evaluations: PaidEvaluation[],
): SalariedPay =>
  totalOf(
    evaluations.map((evaluation): DraftLine => {
      const held = `${civilListDate(evaluation.day)} · ${evaluation.clientName}`;
      if (evaluation.attendance === null) {
        return {
          kind: 'attendance_pending',
          detail: `${held} · Sin marcar`,
          amountCentavos: 0,
        };
      }
      return {
        kind: 'evaluation',
        detail: `${held}${evaluation.attendance === 'no_show' ? ' · no vino' : ''}`,
        amountCentavos: perEvaluationCentavos,
      };
    }),
  );
