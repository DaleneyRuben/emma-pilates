import { reviewChange } from './attendance-review-rules';

const marks = (saved: boolean, attended: number, arrived: number) => ({
  saved,
  attended,
  arrived,
});

// Staff usability scenario 6: the Trainer marked someone the front desk did
// not see arrive. The Administrator decides; until then the class is
// «En revisión».
describe('attendance review changes', () => {
  it('opens a review when the Trainer saw someone and the front desk nobody', () => {
    expect(reviewChange(marks(true, 2, 0), null)).toBe('open');
  });

  it.each([
    ['the attendance is not saved', marks(false, 0, 0)],
    ['the front desk saw someone', marks(true, 2, 1)],
    ['the Trainer saw nobody', marks(true, 0, 0)],
  ])('opens nothing when %s', (_, facts) => {
    expect(reviewChange(facts, null)).toBe('keep');
  });

  it('keeps an open or answered review while they still disagree', () => {
    expect(reviewChange(marks(true, 1, 0), { answered: false })).toBe('keep');
    expect(reviewChange(marks(true, 1, 0), { answered: true })).toBe('keep');
  });

  it('withdraws the review once they agree', () => {
    expect(reviewChange(marks(true, 1, 1), { answered: false })).toBe('close');
    expect(reviewChange(marks(true, 0, 0), { answered: true })).toBe('close');
  });
});
