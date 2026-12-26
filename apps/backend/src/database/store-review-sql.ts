import { currentStoreReviewScope } from './store-review-scope';

// AFT-039: the store-review wall for raw SQL, which the Prisma extension
// cannot see. Report and Administrator queries always read the real studio,
// so these conditions take no scope. Each takes a trusted column reference
// written in code (never a request value).
export const realClientSql = (clientIdColumn: string): string =>
  `NOT EXISTS (SELECT 1 FROM system.accounts store_review_account
     WHERE store_review_account.client_id = ${clientIdColumn}
       AND store_review_account.store_review)`;

export const realBranchSql = (branchIdColumn: string): string =>
  `NOT EXISTS (SELECT 1 FROM booking.branches store_review_branch
     WHERE store_review_branch.id = ${branchIdColumn}
       AND store_review_branch.store_review)`;

// For raw SQL that runs on either side of the wall: the current scope's
// Clients, like the Prisma extension does.
export const scopedClientSql = (clientIdColumn: string): string => {
  const scope = currentStoreReviewScope();
  if (scope === 'all') return 'TRUE';
  return scope === 'real'
    ? realClientSql(clientIdColumn)
    : `NOT ${realClientSql(clientIdColumn)}`;
};

// For a worker job whose raw SQL runs on either side of the wall: the
// current scope's Branches, like the Prisma extension does.
export const scopedBranchSql = (branchIdColumn: string): string => {
  const scope = currentStoreReviewScope();
  if (scope === 'all') return 'TRUE';
  return scope === 'real'
    ? realBranchSql(branchIdColumn)
    : `NOT ${realBranchSql(branchIdColumn)}`;
};
