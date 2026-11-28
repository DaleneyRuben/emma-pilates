import { staffPayStanding, summarizeStaffPay } from './staff-pay';

const civil = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

// Owner, 2026-11-28 (E-D31, RW-sueldos-personal): Por pagar once a statement
// can be approved, Más adelante until then, Pagado when it was paid in the
// month shown.
describe('staff pay standing', () => {
  // Wed 2 Dec 2026, 09:00 in La Paz.
  const now = new Date('2026-12-02T13:00:00.000Z');

  it('is to pay from the Bolivia day it can be approved', () => {
    expect(
      staffPayStanding(
        { state: 'DRAFT', approvableOn: civil('2026-12-01'), paidOn: null },
        now,
      ),
    ).toBe('to_pay');
    expect(
      staffPayStanding(
        { state: 'DRAFT', approvableOn: civil('2026-12-02'), paidOn: null },
        now,
      ),
    ).toBe('to_pay');
    expect(
      staffPayStanding(
        { state: 'DRAFT', approvableOn: civil('2026-12-08'), paidOn: null },
        now,
      ),
    ).toBe('later');
    expect(
      staffPayStanding(
        {
          state: 'APPROVED',
          approvableOn: civil('2026-12-01'),
          paidOn: civil('2026-12-01'),
        },
        now,
      ),
    ).toBe('paid');
  });

  it('counts and adds up each standing, paid at what was paid', () => {
    expect(
      summarizeStaffPay([
        {
          standing: 'to_pay',
          totalCentavos: 143_000,
          paidAmountCentavos: null,
        },
        { standing: 'to_pay', totalCentavos: 45_000, paidAmountCentavos: null },
        { standing: 'later', totalCentavos: 378_000, paidAmountCentavos: null },
        {
          standing: 'paid',
          totalCentavos: 97_500,
          paidAmountCentavos: 100_000,
        },
      ]),
    ).toEqual({
      toPay: { count: 2, totalCentavos: 188_000 },
      later: { count: 1, totalCentavos: 378_000 },
      paid: { count: 1, totalCentavos: 100_000 },
    });
  });
});
