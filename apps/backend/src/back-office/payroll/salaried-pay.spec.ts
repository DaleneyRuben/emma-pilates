import { assistantPay } from './salaried-pay';

// Owner, 2026-11-28 (staff payments, Cambio 8): the Assistant's month is her
// monthly salary. The Nutritionist's Evaluations are paid one statement each
// (evaluation-statements, AFT-027).
describe('salaried pay', () => {
  it('pays the Assistant her monthly salary in one line', () => {
    expect(assistantPay(280_000)).toEqual({
      lines: [
        { kind: 'base', detail: 'Sueldo mensual', amountCentavos: 280_000 },
      ],
      totalCentavos: 280_000,
    });
  });

  // Owner, 2026-12-10 («solo las que asistió»): only an Evaluation marked
  // «Asistió» is paid; one marked «Faltó» pays nothing and leaves no line.
});
