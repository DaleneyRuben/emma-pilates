import { googleReviewNotification, reviewBranchOf } from './google-review';

const centro = {
  id: 'centro',
  reviewUrl: 'https://g.page/r/centro/review',
  archivedAt: null,
};
const norte = { ...centro, id: 'norte' };
const visits = (...branches: (typeof centro)[]) =>
  branches.map((branch) => ({ session: { branch } }));

// Owner, 2026-12-23: the review goes to the Branch where she had most classes.
describe('reviewBranchOf', () => {
  it('chooses the branch with most classes', () => {
    expect(reviewBranchOf(visits(norte, centro, centro))).toBe('centro');
  });

  it('chooses the latest one when they tie', () => {
    expect(reviewBranchOf(visits(norte, centro, centro, norte))).toBe('norte');
  });

  it('asks nothing of whoever has not come yet', () => {
    expect(reviewBranchOf([])).toBeNull();
  });

  it.each([
    ['has no link', { ...centro, reviewUrl: null }],
    ['is archived', { ...centro, archivedAt: new Date() }],
  ])('never sends her to another one when hers %s', (_case, hers) => {
    expect(
      reviewBranchOf([
        ...[hers, hers].map((branch) => ({ session: { branch } })),
        ...visits(norte),
      ]),
    ).toBeNull();
  });
});

describe('googleReviewNotification', () => {
  it('is the notice of the month, with its own key, so it goes out once', () => {
    const occurredAt = new Date('2026-10-31T13:00:00.000Z');
    expect(
      googleReviewNotification(
        { clientId: 'client-1', accountId: 'account-1' },
        'centro',
        occurredAt,
      ),
    ).toEqual({
      accountId: 'account-1',
      category: 'reminder',
      type: 'google_review',
      businessEventKey: 'lifecycle:day_30:client-1',
      title: 'Tu primer mes',
      message: 'Si quieres, cuenta en Google cómo te fue.',
      destination: { type: 'branch', id: 'centro' },
      occurredAt,
    });
  });
});
