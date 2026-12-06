import { deprecatedDurationMonths, isValidPlanValidity } from './plan-validity';

// booking ADR-0005: 30, 60, or 90 days. Booking ADR-0016: a recommendation of
// 1 to 7 classes a week on any Plan, and a badge of up to 20 characters.
describe('plan validity', () => {
  it.each([
    [30, null, null],
    [30, 2, null],
    [60, 3, 'Ideal para empezar'],
    [90, 7, 'Mejor precio'],
  ])(
    'accepts %i days recommending %p with badge %p',
    (durationDays, recommendedWeeklyClasses, badge) => {
      expect(
        isValidPlanValidity({ durationDays, recommendedWeeklyClasses, badge }),
      ).toBe(true);
    },
  );

  it.each([
    [31, null, null],
    [0, null, null],
    [365, null, null],
    [30, 0, null],
    [90, 8, null],
    [60, 2.5, null],
    [60, null, '   '],
    [60, null, 'Una etiqueta muy larga'],
  ])(
    'refuses %i days recommending %p with badge %p',
    (durationDays, recommendedWeeklyClasses, badge) => {
      expect(
        isValidPlanValidity({ durationDays, recommendedWeeklyClasses, badge }),
      ).toBe(false);
    },
  );

  it('derives the deprecated months old builds still read (ADR-0016)', () => {
    expect(deprecatedDurationMonths(30)).toBe(1);
    expect(deprecatedDurationMonths(60)).toBe(2);
    expect(deprecatedDurationMonths(90)).toBe(3);
  });
});
