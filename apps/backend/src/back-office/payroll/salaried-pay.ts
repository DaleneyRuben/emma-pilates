import type { DraftLine } from './pay-statement-rows';

export type SalariedPay = { lines: DraftLine[]; totalCentavos: number };

export type PaidEvaluation = {
  evaluationId: string;
  day: Date;
  clientName: string;
  // Booking's mark: «Asistió», «Faltó», or null while unmarked.
  attendance: 'attended' | 'no_show' | null;
};

// The civil day «Asistió» / «Faltó» marking started (owner round 4, batch of
// 2026-12): an Evaluation held earlier has no mark because there was nothing
// to mark, so its pay line never says «sin marcar». The staff app's «Sin
// marcar» list starts on the same day.
export const attendanceMarkingSince = new Date('2026-12-01T00:00:00.000Z');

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
