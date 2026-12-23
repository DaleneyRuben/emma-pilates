import { expectedRepeated } from './month-costs';

const day = (text: string) => new Date(`${text}T00:00:00.000Z`);
const december = { from: day('2026-12-01') };

describe('what a repeated expense is expected to cost', () => {
  const pays = (month: string, amountCentavos: number, voided = false) => ({
    month: day(month),
    amountCentavos,
    voided,
  });
  const november = day('2026-11-01');

  it('is what the month before it cost', () => {
    expect(
      expectedRepeated(
        [pays('2026-10-01', 800_000), pays('2026-11-01', 850_000)],
        december.from,
      ),
    ).toBe(850_000);
  });

  it('adds up a month paid in parts, in any order', () => {
    const parts = [pays('2026-11-01', 850_000), pays('2026-11-01', 100_000)];
    expect(expectedRepeated(parts, december.from)).toBe(950_000);
    expect(expectedRepeated([...parts].reverse(), december.from)).toBe(950_000);
  });

  it('skips a voided one while another is left', () => {
    const payments = [
      pays('2026-10-01', 800_000),
      pays('2026-11-01', 850_000, true),
    ];
    expect(expectedRepeated(payments, november)).toBe(800_000);
    expect(expectedRepeated(payments, december.from)).toBe(800_000);
  });

  it('is still pending when the only one is voided: only unmarking stops it', () => {
    const payments = [pays('2026-11-01', 850_000, true)];
    expect(expectedRepeated(payments, november)).toBe(850_000);
    expect(expectedRepeated(payments, december.from)).toBe(850_000);
  });

  it('is nothing for the months before the first one', () => {
    expect(
      expectedRepeated([pays('2026-12-01', 850_000)], november),
    ).toBeNull();
    expect(
      expectedRepeated([pays('2026-12-01', 850_000, true)], november),
    ).toBeNull();
  });
});
