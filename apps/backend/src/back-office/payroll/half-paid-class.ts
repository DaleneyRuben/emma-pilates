import { classMoment } from './pay-line-detail';

type PaidLine = { kind: string; detail: string; amountCentavos: number };

// «… · 50 % de Bs 1.534,90», the whole class a «nobody attended» line is a
// share of. The line is the snapshot of what was paid: neither a renamed
// class nor a later pay rule changes it.
const wholeOf = (detail: string): number | null => {
  const match = / % de Bs ([\d.]+)(?:,(\d{2}))?$/.exec(detail);
  return match === null
    ? null
    : Number(match[1].replaceAll('.', '')) * 100 + Number(match[2] ?? 0);
};

/**
 * V03-07 (owner, 2026-12-30): what is left to pay of a class whose half was
 * already paid, if someone did attend. Null when its half was not paid.
 */
export const missingOfHalfPaidClass = (
  lines: readonly PaidLine[],
  startsAt: Date,
): number | null => {
  const line = lines.find(
    ({ kind, detail }) =>
      kind === 'NOBODY_ATTENDED' &&
      detail.startsWith(`${classMoment(startsAt)} · `),
  );
  const whole = line === undefined ? null : wholeOf(line.detail);
  return line === undefined || whole === null
    ? null
    : whole - line.amountCentavos;
};
