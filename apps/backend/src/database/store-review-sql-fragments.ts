import { Prisma } from '../generated/prisma/client';
import { realBranchSql, realClientSql } from './store-review-sql';

// AFT-039: the store-review conditions for a tagged `$queryRaw` template.
export const realClientWhere = (clientIdColumn: string): Prisma.Sql =>
  Prisma.raw(realClientSql(clientIdColumn));

export const realBranchWhere = (branchIdColumn: string): Prisma.Sql =>
  Prisma.raw(realBranchSql(branchIdColumn));
