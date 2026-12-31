import { missingOfHalfPaidClass } from './half-paid-class';
import { trainerPay } from './trainer-pay';

const startsAt = new Date('2026-11-26T22:00:00.000Z');
const linesAt = (classCentavos: number, percent: number) =>
  trainerPay(
    {
      classCentavos,
      includedStudents: 5,
      extraStudentCentavos: 500,
      minimumNotMetCentavos: 0,
      commissionPercent: 0,
      nobodyAttendedPercent: percent,
    },
    {
      sessions: [
        {
          startsAt,
          branchName: 'Achumani',
          classTypeName: 'Mat Pilates',
          bookingsAtWindowClose: 3,
          cancellationCause: null,
          attendance: { saved: true, attended: 0, arrived: 0, review: null },
        },
      ],
      firstPlans: [],
    },
  ).lines.map((line) => ({ ...line, kind: line.kind.toUpperCase() }));

describe('missingOfHalfPaidClass', () => {
  it.each([
    [6500, 50, 3250],
    [153490, 50, 76745],
    [6505, 50, 3252],
  ])(
    'reads from her paid line what is left of %i centavos at %i %%',
    (whole, percent, missing) => {
      expect(missingOfHalfPaidClass(linesAt(whole, percent), startsAt)).toBe(
        missing,
      );
    },
  );

  it('owes nothing more for another class, or one paid in full', () => {
    const lines = linesAt(6500, 50);

    expect(
      missingOfHalfPaidClass(lines, new Date('2026-11-26T23:00:00.000Z')),
    ).toBeNull();
    expect(
      missingOfHalfPaidClass(
        lines.map((line) => ({ ...line, kind: 'CLASS' })),
        startsAt,
      ),
    ).toBeNull();
  });
});
