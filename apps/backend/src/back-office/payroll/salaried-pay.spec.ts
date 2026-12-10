import { assistantPay, nutritionistPay } from './salaried-pay';

const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

// Owner, 2026-11-28 (staff payments, Cambio 8): the Assistant's month is her
// monthly salary; the Nutritionist's is one line per Evaluation at her pay per
// Evaluation, and one the Client missed without notice counts too.
describe('salaried pay', () => {
  it('pays the Assistant her monthly salary in one line', () => {
    expect(assistantPay(280_000)).toEqual({
      lines: [
        { kind: 'base', detail: 'Sueldo mensual', amountCentavos: 280_000 },
      ],
      totalCentavos: 280_000,
    });
  });

  it('pays the Nutritionist each Evaluation, and says which one the Client missed', () => {
    expect(
      nutritionistPay(5_000, [
        {
          day: day('2026-11-03'),
          clientName: 'Carla Rivas',
          attendance: 'attended',
        },
        {
          day: day('2026-11-05'),
          clientName: 'Mariana Paz',
          attendance: 'no_show',
        },
      ]),
    ).toEqual({
      lines: [
        {
          kind: 'evaluation',
          detail: 'mar 3 nov · Carla Rivas',
          amountCentavos: 5_000,
        },
        {
          kind: 'evaluation',
          detail: 'jue 5 nov · Mariana Paz · no vino',
          amountCentavos: 5_000,
        },
      ],
      totalCentavos: 10_000,
    });
    expect(nutritionistPay(5_000, [])).toEqual({ lines: [], totalCentavos: 0 });
  });

  // Owner, 2026-12-10 («(b) Como la instructora»): an Evaluation she has not
  // marked «Asistió» or «Faltó» pays Bs 0, like a class waiting for its
  // Attendance, and holds the statement until she marks it.
  it('pays an unmarked Evaluation Bs 0 until she marks it', () => {
    expect(
      nutritionistPay(5_000, [
        {
          day: day('2026-11-03'),
          clientName: 'Carla Rivas',
          attendance: 'attended',
        },
        { day: day('2026-11-06'), clientName: 'Rosa Gil', attendance: null },
      ]),
    ).toEqual({
      lines: [
        {
          kind: 'evaluation',
          detail: 'mar 3 nov · Carla Rivas',
          amountCentavos: 5_000,
        },
        {
          kind: 'attendance_pending',
          detail: 'vie 6 nov · Rosa Gil · Sin marcar',
          amountCentavos: 0,
        },
      ],
      totalCentavos: 5_000,
    });
  });
});
