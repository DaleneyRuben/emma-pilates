import {
  decideFounderGap,
  decideFounderPlace,
  founderDiscount,
  founderRenewalDeadline,
  isFounder,
  priceFounderPlans,
  founderPriceFrom,
} from './founder-membership';

const day = 24 * 60 * 60 * 1_000;
const civil = (date: string): Date => new Date(`${date}T00:00:00.000Z`);

const rules = {
  founderPlaces: 40,
  founderDiscountPercent: 15,
  founderGapDays: 7,
};

// booking ADR-0013: a next Plan sold before the real end, starting inside
// the 28-day window, is never a gap.
describe('founder gap for a Plan bought in advance', () => {
  const membership = { status: 'active' as const, lostAt: null };
  const end = civil('2026-12-05');

  it('keeps the place when the advance Plan starts inside the window', () => {
    expect(
      decideFounderGap({
        today: civil('2026-12-20'),
        rules,
        membership,
        latestRealEnd: end,
        nextStart: civil('2027-01-02'),
        nextSoldOn: civil('2026-11-06'),
      }),
    ).toEqual({ lose: false });
  });

  it('loses it when the advance Plan starts past the window', () => {
    expect(
      decideFounderGap({
        today: civil('2026-12-20'),
        rules,
        membership,
        latestRealEnd: end,
        nextStart: civil('2027-01-03'),
        nextSoldOn: civil('2026-11-06'),
      }),
    ).toEqual({ lose: true, reason: 'gap' });
  });

  // booking ADR-0024: a closed day may push the next Plan over another one.
  it('counts the window without the days the studio closed', () => {
    const closedDays = new Set([civil('2026-12-20').getTime()]);
    const loses = (nextStart: string) =>
      decideFounderGap({
        today: civil('2026-12-20'),
        rules: { ...rules, closedDays },
        membership,
        latestRealEnd: end,
        nextStart: civil(nextStart),
        nextSoldOn: civil('2026-11-06'),
      }).lose;
    expect(loses('2027-01-03')).toBe(false);
    expect(loses('2027-01-04')).toBe(true);
  });

  it('loses it when the next Plan was sold after the real end', () => {
    expect(
      decideFounderGap({
        today: civil('2026-12-20'),
        rules,
        membership,
        latestRealEnd: end,
        nextStart: civil('2026-12-20'),
        nextSoldOn: civil('2026-12-06'),
      }),
    ).toEqual({ lose: true, reason: 'gap' });
  });
});

describe('founder discount', () => {
  it('takes 15 percent off any Plan except the single class', () => {
    expect(
      founderDiscount({
        classAllowance: 8,
        priceCentavos: 56_000,
        percent: 15,
      }),
    ).toEqual({ discountCentavos: 8_400, amountDueCentavos: 47_600 });
    expect(
      founderDiscount({
        classAllowance: 8,
        priceCentavos: 10_001,
        percent: 15,
      }),
    ).toEqual({ discountCentavos: 1_501, amountDueCentavos: 8_500 });
  });

  // FIX-025 (owner 2026-11-02): the studio charges whole bolivianos, so the
  // discounted price is rounded to the nearest boliviano, ,50 up, and the
  // discount is what is left of the list price.
  it.each([
    [59_000, 50_200, 8_800],
    [29_000, 24_700, 4_300],
    [82_000, 69_700, 12_300],
    [105_000, 89_300, 15_700],
    [10_040, 8_500, 1_540],
  ])(
    'rounds the discounted price of %i centavos to %i, a whole boliviano',
    (priceCentavos, amountDueCentavos, discountCentavos) => {
      expect(
        founderDiscount({ classAllowance: 8, priceCentavos, percent: 15 }),
      ).toEqual({ discountCentavos, amountDueCentavos });
    },
  );

  it.each([
    ['active', false, 'founder'],
    ['active', true, 'founder'],
    ['reserved', false, 'founder'],
    ['reserved', true, 'list'],
    ['lost', false, 'list'],
    ['lost', true, 'list'],
    ['none', false, 'needs-place'],
    ['none', true, 'list'],
  ] as const)(
    'prices a %s place with earlier plan payment %s as %s',
    (held, earlierPlanPayment, price) => {
      expect(founderPriceFrom({ held, earlierPlanPayment })).toBe(price);
    },
  );

  it('shows a founder the discounted price and keeps the list price beside it', () => {
    const plans = [
      { classAllowance: 8, priceCentavos: 56_000 },
      { classAllowance: 16, priceCentavos: 105_000 },
      { classAllowance: 1, priceCentavos: 8_000 },
    ];

    expect(priceFounderPlans(plans, { founder: true, percent: 15 })).toEqual([
      {
        classAllowance: 8,
        priceCentavos: 47_600,
        listPriceCentavos: 56_000,
      },
      {
        classAllowance: 16,
        priceCentavos: 89_300,
        listPriceCentavos: 105_000,
      },
      { classAllowance: 1, priceCentavos: 8_000 },
    ]);
    expect(priceFounderPlans(plans, { founder: false, percent: 15 })).toEqual(
      plans,
    );
  });

  it('never discounts the single class', () => {
    expect(
      founderDiscount({
        classAllowance: 1,
        priceCentavos: 8_000,
        percent: 15,
      }),
    ).toEqual({ discountCentavos: 0, amountDueCentavos: 8_000 });
  });
});

describe('founder places', () => {
  it('gives the next number to the first real Payment and stops at 40', () => {
    expect(
      decideFounderPlace({
        places: 40,
        assigned: 39,
        nextNumber: 40,
        alreadyHeld: false,
        courtesy: false,
      }),
    ).toEqual({ assign: true, number: 40 });
    expect(
      decideFounderPlace({
        places: 40,
        assigned: 40,
        nextNumber: 41,
        alreadyHeld: false,
        courtesy: false,
      }),
    ).toEqual({ assign: false });
  });

  it('gives Courtesy Access no place and never a second number', () => {
    expect(
      decideFounderPlace({
        places: 40,
        assigned: 3,
        nextNumber: 4,
        alreadyHeld: false,
        courtesy: true,
      }),
    ).toEqual({ assign: false });
    expect(
      decideFounderPlace({
        places: 40,
        assigned: 3,
        nextNumber: 4,
        alreadyHeld: true,
        courtesy: false,
      }),
    ).toEqual({ assign: false });
  });

  it('numbers from the provided next number, not from the live count', () => {
    expect(
      decideFounderPlace({
        places: 40,
        assigned: 1,
        nextNumber: 5,
        alreadyHeld: false,
        courtesy: false,
      }),
    ).toEqual({ assign: true, number: 5 });
  });
});

describe('founder gap', () => {
  const membership = { status: 'active' as const, lostAt: null };

  it('ends it after more than 7 uncovered days and keeps exactly 7', () => {
    const today = civil('2026-10-23');
    expect(
      decideFounderGap({
        today,
        rules,
        membership,
        latestRealEnd: new Date(today.getTime() - 9 * day),
        nextStart: null,
      }),
    ).toEqual({ lose: true, reason: 'gap' });
    expect(
      decideFounderGap({
        today,
        rules,
        membership,
        latestRealEnd: new Date(today.getTime() - 8 * day),
        nextStart: null,
      }),
    ).toEqual({ lose: false });
    expect(
      decideFounderGap({
        today,
        rules,
        membership,
        latestRealEnd: new Date(today.getTime() - 7 * day),
        nextStart: null,
      }),
    ).toEqual({ lose: false });
  });

  it('counts uncovered days as next start minus end minus one, and a lost membership stays lost', () => {
    expect(
      decideFounderGap({
        today: civil('2026-11-01'),
        rules,
        membership,
        latestRealEnd: civil('2026-10-20'),
        nextStart: civil('2026-10-28'),
      }),
    ).toEqual({ lose: false });
    expect(
      decideFounderGap({
        today: civil('2026-11-01'),
        rules,
        membership,
        latestRealEnd: civil('2026-10-20'),
        nextStart: civil('2026-10-29'),
      }),
    ).toEqual({ lose: true, reason: 'gap' });
    expect(
      decideFounderGap({
        today: civil('2026-11-01'),
        rules,
        membership: {
          status: 'lost',
          lostAt: civil('2026-10-28'),
        },
        latestRealEnd: civil('2026-10-20'),
        nextStart: civil('2026-10-21'),
      }),
    ).toEqual({ lose: false });
  });
});

describe('founder renewal deadline', () => {
  it('is the real end plus the allowed gap', () => {
    expect(founderRenewalDeadline(civil('2026-10-23'), rules)).toEqual(
      civil('2026-10-31'),
    );
  });

  it('is the last start the gap rule lets through', () => {
    const latestRealEnd = civil('2026-10-23');
    const today = civil('2026-10-25');
    const deadline = founderRenewalDeadline(latestRealEnd, rules);
    const loses = (nextStart: Date) =>
      decideFounderGap({
        today,
        rules,
        membership: { status: 'active', lostAt: null },
        latestRealEnd,
        nextStart,
        nextSoldOn: today,
      }).lose;

    expect(loses(deadline)).toBe(false);
    expect(loses(new Date(deadline.getTime() + day))).toBe(true);
  });
});

describe('isFounder', () => {
  it('is true only while the membership is active', () => {
    expect(isFounder({ status: 'active' })).toBe(true);
    expect(isFounder({ status: 'lost' })).toBe(false);
    expect(isFounder(null)).toBe(false);
  });
});
