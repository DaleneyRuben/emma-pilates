import type { PrismaClient } from '../../generated/prisma/client';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { createPrismaUnfinishedPurchases } from '../payments/unfinished-purchases/prisma-unfinished-purchases';
import { createPrismaFirstClass, type FirstClass } from './prisma-first-class';

/**
 * «Para contactar» shows each person in one list, so nobody gets two different
 * messages: «Compras sin terminar», then «Primera clase», then «Seguimiento».
 */
export const createPrismaContactLists = (
  prisma: PrismaClient,
  dependencies: { now: () => Date } = { now: () => new Date() },
): {
  firstClass: FirstClass;
  /**
   * Who one of the first two lists shows, or was written to about a purchase
   * in the last seven days (booking ADR-0020).
   */
  beforeFollowUp: (
    principal: AuthenticatedPrincipal,
  ) => Promise<ReadonlySet<string>>;
} => {
  const purchases = createPrismaUnfinishedPurchases(prisma, dependencies);
  const withUnfinishedPurchase = async (principal: AuthenticatedPrincipal) =>
    new Set((await purchases.list(principal)).items.map((row) => row.clientId));
  const firstClass = createPrismaFirstClass(prisma, {
    ...dependencies,
    withUnfinishedPurchase,
  });
  return {
    firstClass,
    beforeFollowUp: async (principal) => {
      const buying = await withUnfinishedPurchase(principal);
      const [{ missed, came }, contacted] = await Promise.all([
        firstClass.list(principal, buying),
        purchases.contactedLately(principal),
      ]);
      return new Set([
        ...buying,
        ...contacted,
        ...[...missed, ...came].map((item) => item.clientId),
      ]);
    },
  };
};
