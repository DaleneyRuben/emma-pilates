import { trainerPay, type TrainerPaySession } from './trainer-pay';

// Review finding 1 (PR #447): a class nobody holds a live Booking in has no
// Attendance to take, and her agenda never asks for it. It is never pending,
// or approval would wait forever. Under the 2026-12-09 rule it pays the
// «nobody attended» share; under an older rule it pays the class, as before.
const oldRates = {
  classCentavos: 6_500,
  includedStudents: 4,
  extraStudentCentavos: 800,
  minimumNotMetCentavos: 2_500,
  commissionPercent: 10,
};
const newRates = { ...oldRates, nobodyAttendedPercent: 50 };

const unbooked = (
  rates: typeof oldRates & { nobodyAttendedPercent?: number },
): TrainerPaySession => ({
  bookingsAtWindowClose: 1,
  cancellationCause: null,
  startsAt: new Date('2026-12-08T21:00:00.000Z'),
  endsAt: new Date('2026-12-08T21:50:00.000Z'),
  branchName: 'Sopocachi',
  classTypeName: 'Reformer',
  rates,
  attendance: {
    saved: false,
    booked: 0,
    attended: 0,
    arrived: 0,
    review: null,
  },
});

const now = new Date('2026-12-10T12:00:00.000Z');

describe('trainer pay for an unsaved class with nobody booked', () => {
  it('new rule + booked 0 pays the nobody attended share, never pending', () => {
    const pay = trainerPay(newRates, {
      sessions: [unbooked(newRates)],
      firstPlans: [],
      now,
    });
    expect(pay.lines.map((line) => line.kind)).toEqual(['nobody_attended']);
    expect(pay.totalCentavos).toBe(3_250);
  });

  it('old rule + booked 0 still pays the class', () => {
    const pay = trainerPay(oldRates, {
      sessions: [unbooked(oldRates)],
      firstPlans: [],
      now,
    });
    expect(pay.lines.map((line) => line.kind)).toEqual(['class']);
    expect(pay.totalCentavos).toBe(6_500);
  });
});
