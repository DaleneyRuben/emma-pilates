import { decideGiftClass } from './gift-class';

// BKM-008, decisions §5.2: one extra class on the first Plan of a Client's
// life, never on a single class (owner 2026-12-24), never for a founder, never
// for Courtesy Access.
const realPlan = {
  method: 'cash' as const,
  hidden: false,
  priceCentavos: 59_000,
  classAllowance: 8,
};

describe('decideGiftClass', () => {
  it('gives one class on the first Plan of a Client who is not a founder', () => {
    expect(
      decideGiftClass({
        founder: false,
        earlierPlan: false,
        payment: realPlan,
      }),
    ).toEqual({ classes: 1, reason: 'gift_new_client' });
  });

  it('gives nothing when the same confirmation is retried', () => {
    expect(
      decideGiftClass({
        founder: false,
        earlierPlan: true,
        payment: realPlan,
      }),
    ).toBeNull();
  });

  it('gives nothing to a founder', () => {
    expect(
      decideGiftClass({
        founder: true,
        earlierPlan: false,
        payment: realPlan,
      }),
    ).toBeNull();
  });

  it('treats a courtesy Payment as not a first Plan', () => {
    expect(
      decideGiftClass({
        founder: false,
        earlierPlan: false,
        payment: {
          ...realPlan,
          method: 'courtesy',
          hidden: true,
          priceCentavos: 0,
        },
      }),
    ).toBeNull();
  });

  it('gives nothing with a single class', () => {
    expect(
      decideGiftClass({
        founder: false,
        earlierPlan: false,
        payment: { ...realPlan, classAllowance: 1 },
      }),
    ).toBeNull();
  });

  it('treats a hidden Plan as not a first Plan', () => {
    expect(
      decideGiftClass({
        founder: false,
        earlierPlan: false,
        payment: { ...realPlan, hidden: true },
      }),
    ).toBeNull();
  });
});
