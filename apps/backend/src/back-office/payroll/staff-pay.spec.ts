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

  it('counts people, not statements, and adds up each standing at what was paid', () => {
    const row = (
      staffMemberId: string,
      standing: 'to_pay' | 'later' | 'paid',
      totalCentavos: number,
      paidAmountCentavos: number | null = null,
    ) => ({ staffMemberId, standing, totalCentavos, paidAmountCentavos });

    expect(
      summarizeStaffPay([
        row('daniela', 'to_pay', 143_000),
        // Review: a second unpaid period of hers is not a second person.
        row('daniela', 'to_pay', 10_000),
        row('sofia', 'to_pay', 45_000),
        row('paula', 'later', 378_000),
        row('lucia', 'paid', 97_500, 100_000),
      ]),
    ).toEqual({
      toPay: { count: 2, totalCentavos: 198_000 },
      later: { count: 1, totalCentavos: 378_000 },
      paid: { count: 1, totalCentavos: 100_000 },
    });
  });
});
