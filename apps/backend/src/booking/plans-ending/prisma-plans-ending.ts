import {
  FounderMembershipStatus,
  PaymentState,
  type PrismaClient,
} from '../../generated/prisma/client';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { boliviaDate } from '../../time/bolivia-time';
import { requireOperations } from '../administration/administration-errors';
import { clientPhotoOf } from '../client/client-photo-of';
import { classesLeftOf } from '../first-90-days/classes-left';
import { coveredPlan } from '../first-90-days/covered-plan';
import { realPlanWhere } from '../first-90-days/prisma-plan-contact-alerts';
import { readPlanPauses } from '../health-pause/live-pauses';
import { readFounderRules } from '../payments/prisma-founder-membership';
import { realPlanSaleWhere } from '../payments/real-plan-sale';
import { plansEnding, type PlanEnding } from './plans-ending';

/** «Por vencer», for the Administrator and the Coordinator. */
export const createPrismaPlansEnding = (
  prisma: PrismaClient,
  now: () => Date = () => new Date(),
) => ({
  list: async (principal: AuthenticatedPrincipal): Promise<PlanEnding[]> => {
    requireOperations(principal);
    const today = boliviaDate(now());
    const rows = await prisma.subscription.findMany({
      where: {
        ...coveredPlan(prisma),
        ...realPlanWhere,
        endsOn: { gte: today },
      },
      // The latest one decides: a Plan paid ahead is the next one.
      orderBy: [{ endsOn: 'desc' }, { id: 'asc' }],
      distinct: ['clientId'],
      select: {
        startsOn: true,
        endsOn: true,
        client: {
          select: {
            id: true,
            name: true,
            phone: true,
            profileImageAssetId: true,
            payments: {
              where: { ...realPlanSaleWhere, state: PaymentState.PENDING },
              take: 1,
              select: { id: true },
            },
          },
        },
      },
    });
    const clientIds = rows.map(({ client }) => client.id);
    const [classesLeft, paused, founders, { founderGapDays }] =
      await Promise.all([
        classesLeftOf(prisma, clientIds, today),
        readPlanPauses(prisma, clientIds, today),
        prisma.founderMembership.findMany({
          where: {
            clientId: { in: clientIds },
            deletedAt: null,
            status: FounderMembershipStatus.ACTIVE,
          },
          select: { clientId: true },
        }),
        readFounderRules(prisma),
      ]);
    const withDiscount = new Set(founders.map((founder) => founder.clientId));
    return plansEnding(
      rows.map(({ client, startsOn, endsOn }) => ({
        clientId: client.id,
        name: client.name,
        photo: clientPhotoOf(client.profileImageAssetId),
        phone: client.phone,
        startsOn,
        planEndsOn: endsOn,
        classesLeft: classesLeft.get(client.id) ?? 0,
        hasNextPlan: client.payments.length > 0,
        paused: paused.get(client.id)?.running === true,
        founderGapDays: withDiscount.has(client.id) ? founderGapDays : null,
      })),
      today,
    );
  },
});

export type PlansEnding = ReturnType<typeof createPrismaPlansEnding>;
