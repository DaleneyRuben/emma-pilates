import { trainerPay, type TrainerPaySession } from './trainer-pay';

// Tester, round 4 (2026-12-10): a class that has not ended yet is neither
// paid nor «sin asistencia». It gives no line until it ends, the same «ended»
// as the agenda's pending rule (endsAt <= now).
const rates = {
  classCentavos: 6_500,
  includedStudents: 4,
  extraStudentCentavos: 800,
  minimumNotMetCentavos: 2_500,
  commissionPercent: 10,
  nobodyAttendedPercent: 50,
};

// Thursday 10 December 2026, 17:00 to 17:50 in Bolivia.
const startsAt = new Date('2026-12-10T21:00:00.000Z');
const endsAt = new Date('2026-12-10T21:50:00.000Z');

const session = (
  changed: Partial<TrainerPaySession> = {},
): TrainerPaySession => ({
  bookingsAtWindowClose: 2,
  cancellationCause: null,
  startsAt,
  endsAt,
  branchName: 'Sopocachi',
  classTypeName: 'Reformer',
  rates,
  attendance: {
    saved: false,
    booked: 2,
    attended: 0,
    arrived: 0,
    review: null,
  },
  ...changed,
});

const kindsAt = (now: Date, ...sessions: TrainerPaySession[]) =>
  trainerPay(rates, { sessions, firstPlans: [], now }).lines.map(
    (line) => line.kind,
  );

describe('trainer pay for a class that has not ended', () => {
  it('gives no line before the class ends, even while it runs', () => {
    expect(kindsAt(new Date('2026-12-10T20:21:00.000Z'), session())).toEqual(
      [],
    );
    expect(kindsAt(new Date('2026-12-10T21:49:59.000Z'), session())).toEqual(
      [],
    );
  });

  it('holds it as pending once it has ended without attendance', () => {
    expect(kindsAt(endsAt, session())).toEqual(['attendance_pending']);
  });

  it('pays nothing early even with attendance already saved', () => {
    const saved = session({
      attendance: {
        saved: true,
        booked: 2,
        attended: 2,
        arrived: 2,
        review: null,
      },
    });
    expect(kindsAt(new Date('2026-12-10T21:30:00.000Z'), saved)).toEqual([]);
    expect(kindsAt(endsAt, saved)).toEqual(['class']);
  });

  it('still pays a minimum_not_met cancellation before its hour', () => {
    expect(
      kindsAt(
        new Date('2026-12-10T19:00:00.000Z'),
        session({
          bookingsAtWindowClose: null,
          cancellationCause: 'minimum_not_met',
        }),
      ),
    ).toEqual(['minimum_not_met']);
  });

  it('keeps the earlier behaviour when the caller gives no clock', () => {
    expect(
      trainerPay(rates, { sessions: [session()], firstPlans: [] }).lines.map(
        (line) => line.kind,
      ),
    ).toEqual(['attendance_pending']);
  });
});
