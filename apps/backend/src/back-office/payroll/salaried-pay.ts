import { civilListDate } from './pay-line-detail';
import type { DraftLine } from './pay-statement-rows';

export type SalariedPay = { lines: DraftLine[]; totalCentavos: number };

export type PaidEvaluation = { day: Date; clientName: string; noShow: boolean };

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
export const nutritionistPay = (
  perEvaluationCentavos: number,
  evaluations: PaidEvaluation[],
): SalariedPay =>
  totalOf(
    evaluations.map((evaluation) => ({
      kind: 'evaluation',
      detail: `${civilListDate(evaluation.day)} · ${evaluation.clientName}${
        evaluation.noShow ? ' · no vino' : ''
      }`,
      amountCentavos: perEvaluationCentavos,
    })),
  );
