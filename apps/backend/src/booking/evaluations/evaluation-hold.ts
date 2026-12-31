// A transfer holds the slot for 24 hours, then the worker releases it.
export const evaluationHoldMilliseconds = 24 * 60 * 60 * 1_000;

export const evaluationHoldExpiresAt = (submittedAt: Date): Date =>
  new Date(submittedAt.getTime() + evaluationHoldMilliseconds);
