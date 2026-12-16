import { Prisma } from '../generated/prisma/client';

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

// The same conditions for a tagged `$queryRaw` template.
export const realClientWhere = (clientIdColumn: string): Prisma.Sql =>
  Prisma.raw(realClientSql(clientIdColumn));

export const realBranchWhere = (branchIdColumn: string): Prisma.Sql =>
  Prisma.raw(realBranchSql(branchIdColumn));
