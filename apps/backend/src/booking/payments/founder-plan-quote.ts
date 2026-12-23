import type { Prisma } from '../../generated/prisma/client';
import { FounderMembershipStatus } from '../../generated/prisma/client';
import { founderGapWouldLose, readDiscountStartsBy } from './founder-gap';
import { lapsedHold } from './founder-reservation';
import { priceFounderPlans } from './founder-membership';
import {
  readFounderPrice,
  readFounderRules,
} from './prisma-founder-membership';
import { todayOf } from './prisma-start-date-allocation';

type Transaction = Prisma.TransactionClient;

// The list the Client and the Assistant read is priced by the same rule the
// sale charges with (readFounderPrice): a founder sees 15 % on every renewal,
// a first Plan sees it while a place is free, and a gap that the sale would
// count as lost already shows the list price. The price holds for a start up to
// `discountStartsBy`; a later one pays the list price (owner, 2026-12-23).
export const priceFounderPlanList = async <
  T extends {
    classAllowance: number;
    priceCentavos: number;
  },
>(
  transaction: Transaction,
  clientId: string | null,
  plans: T[],
  now: Date = new Date(),
): Promise<
  Array<
    T & {
      listPriceCentavos?: number;
      launchPlacesLeft?: number;
      discountStartsBy?: string;
    }
  >
> => {
  if (clientId === null) return plans;
  const rules = await readFounderRules(transaction);
  const quote = await quotesFounderPrice(transaction, clientId, rules, now);
  if (quote === null) return plans;
  const priced = priceFounderPlans(plans, {
    founder: true,
    percent: rules.founderDiscountPercent,
  });
  // BKM-019: the places left reach the Client only when 10 or fewer remain,
  // so the internal total of founder places never leaves the backend.
  const { placesLeft, discountStartsBy } = quote;
  return priced.map((plan) =>
    plan.listPriceCentavos === undefined
      ? plan
      : {
          ...plan,
          ...(placesLeft === null || placesLeft > launchPlacesShownFrom
            ? {}
            : { launchPlacesLeft: placesLeft }),
          ...(discountStartsBy === undefined ? {} : { discountStartsBy }),
        },
  );
};

const launchPlacesShownFrom = 10;

const quotesFounderPrice = async (
  transaction: Transaction,
  clientId: string,
  rules: { founderPlaces: number },
  now: Date,
): Promise<{ placesLeft: number | null; discountStartsBy?: string } | null> => {
  const { held, price } = await readFounderPrice(transaction, {
    clientId,
    now,
  });
  if (price === 'list') return null;
  // A founder's renewal keeps 15 % whatever the places, so no count shows.
  const renewal = { placesLeft: null };
  if (price === 'founder') {
    if (held?.status !== FounderMembershipStatus.ACTIVE) return renewal;
    const today = todayOf(now);
    if (
      await founderGapWouldLose(transaction, {
        clientId,
        nextStart: today,
        today,
        held,
      })
    ) {
      return null;
    }
    return {
      ...renewal,
      discountStartsBy: await readDiscountStartsBy(transaction, {
        clientId,
        today,
        held,
      }),
    };
  }
  const placesTaken = await transaction.founderMembership.count({
    where: {
      deletedAt: null,
      status: {
        in: [FounderMembershipStatus.ACTIVE, FounderMembershipStatus.RESERVED],
      },
      NOT: lapsedHold(now),
    },
  });
  return placesTaken < rules.founderPlaces
    ? { placesLeft: rules.founderPlaces - placesTaken }
    : null;
};
