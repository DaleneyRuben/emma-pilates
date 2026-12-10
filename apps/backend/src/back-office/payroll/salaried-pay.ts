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
// snapshot. Owner, 2026-12-10 («solo las que asistió»): only an Evaluation
// marked «Asistió» is paid; one marked «Faltó» pays nothing and leaves no line.
// One not yet marked («(b) Como la instructora») pays Bs 0 as
// attendance_pending, which holds the statement's approval like a Trainer's
// class waiting for its Attendance.
export const nutritionistPay = (
  perEvaluationCentavos: number,
  evaluations: PaidEvaluation[],
): SalariedPay =>
  totalOf(
    evaluations.flatMap((evaluation): DraftLine[] => {
      const held = `${civilListDate(evaluation.day)} · ${evaluation.clientName}`;
      if (evaluation.attendance === 'no_show') return [];
      if (evaluation.attendance === null) {
        return [
          {
            kind: 'attendance_pending',
            detail: `${held} · Sin marcar`,
            amountCentavos: 0,
          },
        ];
      }
      return [
        {
          kind: 'evaluation',
          detail: held,
          amountCentavos: perEvaluationCentavos,
        },
      ];
    }),
  );
