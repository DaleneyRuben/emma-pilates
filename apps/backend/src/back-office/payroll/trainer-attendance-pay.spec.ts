import {
  trainerPay,
  type SessionAttendance,
  type TrainerPaySession,
} from './trainer-pay';

// The owner's pay rules from 2026-12-09 (staff usability, scenarios 1-6).
const rates = {
  classCentavos: 6_500,
  includedStudents: 4,
  extraStudentCentavos: 800,
  minimumNotMetCentavos: 0,
  commissionPercent: 10,
  nobodyAttendedPercent: 50,
};
const earlierRates = {
  ...rates,
  minimumNotMetCentavos: 2_500,
  nobodyAttendedPercent: null,
};

// Thursday 10 December 2026, 18:00 in Bolivia.
const thursday = new Date('2026-12-10T22:00:00.000Z');
const place = 'jue 10 dic · 18:00 · Sopocachi · Reformer';

const session = (
  attendance: SessionAttendance | null,
  changed: Partial<TrainerPaySession> = {},
): TrainerPaySession => ({
  bookingsAtWindowClose: 6,
  cancellationCause: null,
  startsAt: thursday,
  branchName: 'Sopocachi',
  classTypeName: 'Reformer',
  rates,
  attendance,
  ...changed,
});

const saved = (
  attended: number,
  arrived: number,
  review: SessionAttendance['review'] = null,
): SessionAttendance => ({ saved: true, attended, arrived, review });

const linesOf = (...sessions: TrainerPaySession[]) =>
  trainerPay(earlierRates, { sessions, firstPlans: [] }).lines;

describe('trainer pay with attendance', () => {
  it('pays nothing, and shows nothing, for a class cancelled for the minimum', () => {
    expect(
      linesOf(
        session(null, {
          bookingsAtWindowClose: null,
          cancellationCause: 'minimum_not_met',
        }),
      ),
    ).toEqual([]);
  });

  it('pays Bs 0 until the Trainer saves the attendance', () => {
    expect(
      linesOf(session({ saved: false, attended: 0, arrived: 0, review: null })),
    ).toEqual([
      {
        kind: 'attendance_pending',
        detail: `${place} · Falta tomar asistencia`,
        amountCentavos: 0,
      },
    ]);
  });

  it('pays the class by its bookings when the Trainer and the front desk saw someone', () => {
    expect(linesOf(session(saved(4, 3)))).toEqual([
      {
        kind: 'class',
        detail: `${place} · 6 clientas, 2 extra`,
        amountCentavos: 8_100,
      },
    ]);
  });

  it.each([
    ['nobody marked anywhere', saved(0, 0)],
    ['the Trainer marked nobody, on her word', saved(0, 2)],
    ['the Administrator answered «No vino»', saved(2, 0, 'nobody_attended')],
  ])('pays half when %s', (_, attendance) => {
    expect(linesOf(session(attendance))).toEqual([
      {
        kind: 'nobody_attended',
        detail: `${place} · 50 % de Bs 81`,
        amountCentavos: 4_050,
      },
    ]);
  });

  it('pays Bs 0 «En revisión» while the Administrator has not answered', () => {
    const inReview = {
      kind: 'attendance_in_review',
      detail: `${place} · En revisión`,
      amountCentavos: 0,
    };
    expect(linesOf(session(saved(2, 0, 'open')))).toEqual([inReview]);
    expect(linesOf(session(saved(2, 0)))).toEqual([inReview]);
  });

  it('pays the class in full when the Administrator answered «Sí vino»', () => {
    expect(linesOf(session(saved(2, 0, 'someone_attended')))).toMatchObject([
      { kind: 'class', amountCentavos: 8_100 },
    ]);
  });

  // BUG1 (owner, 2026-12-10): unsaved attendance pays Bs 0 under any rule,
  // so the agenda's «pendiente» never sits on a class already paid.
  it('pays Bs 0 until the attendance is saved, under the earlier rules too', () => {
    const pay = trainerPay(earlierRates, {
      sessions: [
        session(
          { saved: false, attended: 0, arrived: 0, review: null },
          { rates: earlierRates },
        ),
      ],
      firstPlans: [],
    });
    expect(pay).toEqual({
      lines: [
        {
          kind: 'attendance_pending',
          detail: `${place} · Falta tomar asistencia`,
          amountCentavos: 0,
        },
      ],
      totalCentavos: 0,
    });
  });

  it('still pays an earlier-rule class nobody holds a place in, as the agenda never asks for it', () => {
    expect(
      linesOf(
        session(
          { saved: false, booked: 0, attended: 0, arrived: 0, review: null },
          { rates: earlierRates },
        ),
      ),
    ).toMatchObject([{ kind: 'class', amountCentavos: 8_100 }]);
  });

  it('keeps the earlier rules for a class before 2026-12-09', () => {
    expect(
      linesOf(
        session(saved(0, 0), { rates: earlierRates }),
        session(null, {
          rates: earlierRates,
          bookingsAtWindowClose: null,
          cancellationCause: 'minimum_not_met',
        }),
      ),
    ).toEqual([
      expect.objectContaining({ kind: 'class', amountCentavos: 8_100 }),
      expect.objectContaining({
        kind: 'minimum_not_met',
        amountCentavos: 2_500,
      }),
    ]);
  });
});
