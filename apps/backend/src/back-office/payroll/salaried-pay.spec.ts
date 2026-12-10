import {
  assistantPay,
  attendanceMarkingSince,
  nutritionistPay,
} from './salaried-pay';

const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

// Owner, 2026-11-28 (staff payments, Cambio 8): the Assistant's month is her
// monthly salary; the Nutritionist's is one line per Evaluation at her pay per
// Evaluation the Client attended.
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
  it('pays the Nutritionist each Evaluation the Client attended, and nothing for one she missed', () => {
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
      ],
      totalCentavos: 5_000,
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

  // Marking started on 2026-12-01: an older Evaluation has no mark because
  // there was nothing to mark, so it is paid unless the Client missed it, and
  // never holds an older statement.
  it('pays an unmarked Evaluation held before marking started', () => {
    expect(attendanceMarkingSince).toEqual(day('2026-12-01'));
    expect(
      nutritionistPay(5_000, [
        { day: day('2026-11-30'), clientName: 'Rosa Gil', attendance: null },
        {
          day: day('2026-11-29'),
          clientName: 'Eva Paz',
          attendance: 'no_show',
        },
        { day: day('2026-12-01'), clientName: 'Ana Rojas', attendance: null },
      ]),
    ).toEqual({
      lines: [
        {
          kind: 'evaluation',
          detail: 'lun 30 nov · Rosa Gil',
          amountCentavos: 5_000,
        },
        {
          kind: 'attendance_pending',
          detail: 'mar 1 dic · Ana Rojas · Sin marcar',
          amountCentavos: 0,
        },
      ],
      totalCentavos: 5_000,
    });
  });
});
