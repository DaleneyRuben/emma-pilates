import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { AdministrationError } from '../administration/administration-errors';

export type ReviewAnswer = 'someone_attended' | 'nobody_attended';

export type ReviewState = {
  answer: ReviewAnswer | null;
  // An approved Pay Statement of the Trainer already covers the class.
  paid: boolean;
};

const requireAdministrator = (principal: AuthenticatedPrincipal): void => {
  const { identity } = principal;
  if (identity.kind !== 'staff' || identity.role !== 'administrator') {
    throw new AdministrationError('administration_access_denied');
  }
};

// Staff usability scenario 6 (owner, 2026-12-05): the Administrator answers
// once; a different answer needs «Reabrir» first, so the change is explicit.
export const answerChange = (
  principal: AuthenticatedPrincipal,
  review: ReviewState,
  answer: ReviewAnswer,
): 'answer' | 'nothing' => {
  requireAdministrator(principal);
  if (review.answer === null) return 'answer';
  if (review.answer === answer) return 'nothing';
  throw new AdministrationError('attendance_review_answered');
};

// A paid class keeps its answer: the money already left.
export const reopenChange = (
  principal: AuthenticatedPrincipal,
  review: ReviewState,
): 'reopen' | 'nothing' => {
  requireAdministrator(principal);
  if (review.answer === null) return 'nothing';
  if (review.paid) throw new AdministrationError('attendance_review_paid');
  return 'reopen';
};
