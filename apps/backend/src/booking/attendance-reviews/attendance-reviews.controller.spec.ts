import { AdministrationError } from '../administration/administration-errors';
import { AttendanceReviewsController } from './attendance-reviews.controller';

const bearer = 'Bearer AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
const reviewId = '55555555-5555-4555-8555-555555555555';
const administrator = {
  accountId: 'administrator-account',
  authenticationSessionId: 'session',
  identity: {
    kind: 'staff' as const,
    staffMemberId: 'administrator',
    role: 'administrator' as const,
    branchIds: [],
  },
};

describe('AttendanceReviewsController', () => {
  const resolvePrincipal = jest.fn();
  const reviews = { list: jest.fn(), answer: jest.fn(), reopen: jest.fn() };
  const controller = new AttendanceReviewsController(reviews, resolvePrincipal);

  beforeEach(() => {
    jest.resetAllMocks();
    resolvePrincipal.mockResolvedValue(administrator);
  });

  it('lists, answers, and reopens for the Administrator', async () => {
    reviews.list.mockResolvedValue([]);
    await expect(controller.list(bearer)).resolves.toEqual({ items: [] });

    await controller.answer(reviewId, { answer: 'nobody_attended' }, bearer);
    expect(reviews.answer).toHaveBeenCalledWith(
      reviewId,
      'nobody_attended',
      administrator,
    );

    await controller.reopen(reviewId, bearer);
    expect(reviews.reopen).toHaveBeenCalledWith(reviewId, administrator);
  });

  it('answers each refusal with its stable code', async () => {
    await expect(
      controller.answer(reviewId, { answer: 'maybe' }, bearer),
    ).rejects.toMatchObject({ status: 400 });

    reviews.reopen.mockRejectedValue(
      new AdministrationError('attendance_review_paid'),
    );
    await expect(controller.reopen(reviewId, bearer)).rejects.toMatchObject({
      status: 409,
      response: { code: 'attendance_review_paid' },
    });
  });
});
