import { payPeriodLabel, paidForText } from './pay-period-label';

const day = (text: string) => new Date(`${text}T00:00:00.000Z`);

// AFT-027 (follow-ups 339, 339a and 339b): one label for a pay period on
// every surface.
describe('pay period label', () => {
  it('names a day, a week, a range and a month', () => {
    expect(
      payPeriodLabel({ from: day('2026-12-16'), until: day('2026-12-17') }),
    ).toBe('Miércoles 16 dic');
    expect(
      payPeriodLabel({ from: day('2026-12-07'), until: day('2026-12-14') }),
    ).toBe('Semana 7–13 dic');
    expect(
      payPeriodLabel({ from: day('2026-12-28'), until: day('2027-01-04') }),
    ).toBe('Semana 28 dic – 3 ene');
    expect(
      payPeriodLabel({ from: day('2026-12-01'), until: day('2026-12-16') }),
    ).toBe('1–15 dic');
    expect(
      payPeriodLabel({ from: day('2026-12-21'), until: day('2027-01-01') }),
    ).toBe('21–31 dic');
    expect(
      payPeriodLabel({ from: day('2026-12-30'), until: day('2027-01-02') }),
    ).toBe('30 dic – 1 ene');
    expect(
      payPeriodLabel({ from: day('2026-12-01'), until: day('2027-01-01') }),
    ).toBe('Diciembre');
  });

  it('names an Evaluation by its Client', () => {
    expect(
      payPeriodLabel({
        from: day('2026-12-16'),
        until: day('2026-12-17'),
        evaluationClientName: 'Mariana Peña',
      }),
    ).toBe('Evaluación · Mariana Peña');
  });

  it('says what a payment paid, the way 339b words it', () => {
    expect(
      paidForText({ from: day('2026-12-16'), until: day('2026-12-17') }),
    ).toBe('el día 16 dic');
    expect(
      paidForText({ from: day('2026-12-07'), until: day('2026-12-14') }),
    ).toBe('la semana 7–13 dic');
    expect(
      paidForText({ from: day('2026-11-16'), until: day('2026-12-01') }),
    ).toBe('la quincena 16–30 nov');
    expect(
      paidForText({ from: day('2026-12-01'), until: day('2026-12-07') }),
    ).toBe('los días 1–6 dic');
    expect(
      paidForText({ from: day('2026-11-01'), until: day('2026-12-01') }),
    ).toBe('noviembre');
  });
});
