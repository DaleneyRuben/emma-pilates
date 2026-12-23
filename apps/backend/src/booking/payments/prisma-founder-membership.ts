import type { Prisma } from '../../generated/prisma/client';
import {
  AuditActorKind,
  AuditOutcome,
  FounderMembershipStatus,
} from '../../generated/prisma/client';
import {
  decideFounderPlace,
  founderDiscount,
  founderPriceFrom,
  isFounder,
  type FounderRules,
  type HeldFounderPlace,
} from './founder-membership';
import { hasEarlierPlanPayment } from './founder-plan-history';
import { readSaleRules, type SaleRules } from './sale-rules';
import { lapsedHold } from './founder-reservation';
import { readClosedDays } from '../studio-closures/read-closed-days';
import { reclaimMissingFounderPlace } from './founder-grant-audit';

type Transaction = Prisma.TransactionClient;

export type FounderSale = {
  discountCentavos: number;
  discountReason: 'founder' | null;
  amountDueCentavos: number;
  /** The sale is a founder's, so holdFounderPlace names it. */
  holdsFounderPlace: boolean;
  /** The number of a new place holdFounderPlace still has to reserve. */
  numberToReserve: number | null;
};

export const readFounderRules = async (
  transaction: Transaction,
): Promise<FounderRules> => {
  const version = await transaction.studioSettingsVersion.findFirst({
    orderBy: { version: 'desc' },
    select: {
      founderPlaces: true,
      founderDiscountPercent: true,
      founderGapDays: true,
    },
  });
  if (version === null) throw new Error('Studio Settings have no version');
  return { ...version, closedDays: await readClosedDays(transaction) };
};

const founderStatusOf = (status: FounderMembershipStatus): 'active' | 'lost' =>
  status === FounderMembershipStatus.ACTIVE ? 'active' : 'lost';

// Active only. A lost or reserved membership answers false, which is the
// seam BKM-008 calls when the two branches meet.
export const readIsFounder = async (
  transaction: Transaction,
  clientId: string,
): Promise<boolean> => {
  const membership = await transaction.founderMembership.findFirst({
    where: { clientId, deletedAt: null },
    select: { status: true, clientId: true },
  });

  return isFounder(
    membership === null ? null : { status: founderStatusOf(membership.status) },
  );
};

export const heldFounderPlace = (
  held: { status: FounderMembershipStatus } | null,
): HeldFounderPlace => {
  if (held === null) return 'none';
  if (held.status === FounderMembershipStatus.ACTIVE) return 'active';
  if (held.status === FounderMembershipStatus.RESERVED) return 'reserved';
  return 'lost';
};

export type HeldFounder = {
  id: string;
  status: FounderMembershipStatus;
  number: number;
  since: Date;
};

export const readHeldFounder = (
  transaction: Transaction,
  clientId: string,
  now?: Date,
): Promise<HeldFounder | null> =>
  transaction.founderMembership.findFirst({
    where: {
      clientId,
      deletedAt: null,
      ...(now === undefined ? {} : { NOT: lapsedHold(now) }),
    },
    select: { id: true, status: true, number: true, since: true },
  });

// The quote and the sale both read the founder price here. A free place is
// still needed for 'needs-place': the sale claims it under the lock.
export const readFounderPrice = async (
  transaction: Transaction,
  input: {
    clientId: string;
    paymentId?: string;
    held?: HeldFounder | null;
    earlierPlanPayment?: boolean;
    now?: Date;
  },
) => {
  const held =
    input.held === undefined
      ? await readHeldFounder(transaction, input.clientId, input.now)
      : input.held;
  const place = heldFounderPlace(held);
  const price = founderPriceFrom({
    held: place,
    earlierPlanPayment:
      place === 'none' || place === 'reserved'
        ? (input.earlierPlanPayment ??
          (await hasEarlierPlanPayment(transaction, input)))
        : false,
  });
  return { held, price };
};

export const readFounderRenewal = async (
  transaction: Transaction,
  clientId: string,
): Promise<Pick<FounderRules, 'founderGapDays' | 'closedDays'> | null> => {
  if (!(await readIsFounder(transaction, clientId))) return null;
  return readFounderRules(transaction);
};

// The list price stays on the Payment; the discount is stored beside it.
export const priceFounderSale = async (
  transaction: Transaction,
  input: {
    clientId: string;
    classAllowance: number;
    priceCentavos: number;
    creditAppliedCentavos: number;
    now: Date;
    courtesy: boolean;
    hidden: boolean;
    skipClaim?: boolean;
    activate: boolean;
    paymentId?: string;
    /** What this transaction already read, to spare a round trip each. */
    held?: HeldFounder | null;
    earlierPlanPayment?: boolean;
    rules?: SaleRules;
  },
): Promise<FounderSale> => {
  const rules = input.rules ?? (await readSaleRules(transaction));
  const founder = await claimFounderPlace(transaction, {
    clientId: input.clientId,
    now: input.now,
    courtesy: input.courtesy,
    hidden: input.hidden,
    skipClaim: input.skipClaim === true,
    priceCentavos: input.priceCentavos,
    classAllowance: input.classAllowance,
    paymentId: input.paymentId,
    activate: input.activate,
    held: input.held,
    earlierPlanPayment: input.earlierPlanPayment,
    rules,
  });
  if (!founder.founder) {
    return {
      discountCentavos: 0,
      discountReason: null,
      amountDueCentavos: input.priceCentavos - input.creditAppliedCentavos,
      holdsFounderPlace: false,
      numberToReserve: null,
    };
  }
  const priced = founderDiscount({
    classAllowance: input.classAllowance,
    priceCentavos: input.priceCentavos,
    percent: rules.founderDiscountPercent,
  });
  const amountDueCentavos = Math.max(
    0,
    priced.amountDueCentavos - input.creditAppliedCentavos,
  );
  return {
    discountCentavos: priced.discountCentavos,
    discountReason: priced.discountCentavos > 0 ? 'founder' : null,
    amountDueCentavos,
    holdsFounderPlace: true,
    numberToReserve: founder.reserve ? founder.number : null,
  };
};

const auditGranted = (
  transaction: Transaction,
  input: {
    membershipId: string;
    clientId: string;
    number: number;
    paymentId: string;
    now: Date;
  },
) =>
  transaction.auditRecord.create({
    data: {
      actionCode: 'founder_membership.granted',
      outcome: AuditOutcome.SUCCEEDED,
      actorKind: AuditActorKind.SYSTEM,
      targetType: 'founder_membership',
      targetId: input.membershipId,
      correlationId: input.paymentId,
      occurredAt: input.now,
      metadata: {
        clientId: input.clientId,
        number: input.number,
        paymentId: input.paymentId,
      },
    },
  });

// Courtesy Access calls this and never takes a place. A real sale claims
// through priceFounderSale instead.
export const grantFounderPlace = async (
  transaction: Transaction,
  input: { clientId: string; paymentId: string; now: Date; courtesy: boolean },
): Promise<{ granted: boolean; number: number | null }> => {
  if (input.courtesy) return { granted: false, number: null };
  await lockFounderPlaces(transaction);
  const claimed = await claimFounderPlace(transaction, {
    clientId: input.clientId,
    now: input.now,
    courtesy: false,
    hidden: false,
    priceCentavos: 1,
    classAllowance: 2,
    paymentId: input.paymentId,
    activate: true,
  });
  return { granted: claimed.founder, number: claimed.number };
};

// One transaction at a time gives, confirms, or releases places. Taken as a
// Serializable transaction's first statement it comes before the snapshot,
// which PostgreSQL promises for LOCK TABLE and not for an advisory lock: who
// waited then reads what the one before her committed instead of failing.
// This mode stops nobody else from reading or writing the table.
export const lockFounderPlaces = (transaction: Transaction) =>
  transaction.$executeRaw`LOCK TABLE booking.founder_memberships IN SHARE UPDATE EXCLUSIVE MODE`;

const qualifiesForAPlace = (input: {
  courtesy: boolean;
  hidden: boolean;
  priceCentavos: number;
  classAllowance: number;
}): boolean =>
  !input.courtesy &&
  !input.hidden &&
  input.priceCentavos > 0 &&
  input.classAllowance > singleClassAllowance();

const singleClassAllowance = (): number => 1;

type PlaceClaim = {
  clientId: string;
  now: Date;
  courtesy: boolean;
  hidden: boolean;
  skipClaim?: boolean;
  priceCentavos: number;
  classAllowance: number;
  paymentId?: string;
  activate: boolean;
  /** A late confirmation honours the founder price over the cap (FIX-013). */
  overCap?: boolean;
  held?: HeldFounder | null;
  earlierPlanPayment?: boolean;
  rules?: SaleRules;
};

// Its transaction locked the places first (createSaleTransaction). A cash
// sale activates in the same transaction; a transfer reserves until
// confirmation, and holdFounderPlace writes that once the sale exists.
export const claimFounderPlace = async (
  transaction: Transaction,
  input: PlaceClaim,
): Promise<{ founder: boolean; number: number | null; reserve?: true }> => {
  if (!qualifiesForAPlace(input) || input.skipClaim === true) {
    return { founder: false, number: null };
  }

  const { held, price } = await readFounderPrice(transaction, input);
  if (price === 'list') return { founder: false, number: null };
  if (held !== null && price === 'founder') {
    if (held.status === FounderMembershipStatus.RESERVED && input.activate) {
      await transaction.founderMembership.update({
        where: { id: held.id },
        data: {
          status: FounderMembershipStatus.ACTIVE,
          paymentId: input.paymentId ?? null,
          purchaseIntentId: null,
        },
      });
    }
    return { founder: true, number: held.number };
  }

  const rules = input.rules ?? (await readSaleRules(transaction));
  const decision = decideFounderPlace({
    places:
      input.overCap === true ? Number.MAX_SAFE_INTEGER : rules.founderPlaces,
    assigned: rules.founderPlacesTaken,
    nextNumber: rules.lastFounderNumber + 1,
    alreadyHeld: false,
    courtesy: false,
  });
  if (!decision.assign) return { founder: false, number: null };

  if (!input.activate) {
    return { founder: true, number: decision.number, reserve: true };
  }

  const created = await transaction.founderMembership.create({
    data: {
      clientId: input.clientId,
      number: decision.number,
      since: input.now,
      status: FounderMembershipStatus.ACTIVE,
    },
    select: { id: true, number: true },
  });
  if (input.paymentId !== undefined) {
    await auditGranted(transaction, {
      membershipId: created.id,
      clientId: input.clientId,
      number: created.number,
      paymentId: input.paymentId,
      now: input.now,
    });
  }
  return { founder: true, number: created.number };
};

// A place the desk's QR still holds belongs to no sale: a single class bought
// meanwhile must not turn it into hers for good.
const isReservedFor = async (
  transaction: Transaction,
  held: { paymentId: string | null; purchaseIntentId: string | null },
  paymentId: string,
): Promise<boolean> => {
  if (held.paymentId === paymentId) return true;
  const sale = await transaction.payment.findUniqueOrThrow({
    where: { id: paymentId },
    select: { purchaseIntentId: true, discountReason: true },
  });
  return (
    sale.discountReason === 'founder' ||
    (held.purchaseIntentId !== null &&
      held.purchaseIntentId === sale.purchaseIntentId)
  );
};

// Confirmation of a transfer flips the reservation; its transaction locked
// the places first. A cash sale already activated it while pricing.
export const confirmFounderPlace = async (
  transaction: Transaction,
  input: { clientId: string; paymentId: string; now: Date },
): Promise<void> => {
  const held = await transaction.founderMembership.findFirst({
    where: { clientId: input.clientId, deletedAt: null },
    select: {
      id: true,
      status: true,
      number: true,
      paymentId: true,
      purchaseIntentId: true,
    },
  });
  if (held === null) {
    await reclaimMissingFounderPlace(transaction, input);
    return;
  }
  if (held.status !== FounderMembershipStatus.RESERVED) return;
  if (!(await isReservedFor(transaction, held, input.paymentId))) return;
  await transaction.founderMembership.update({
    where: { id: held.id },
    data: {
      status: FounderMembershipStatus.ACTIVE,
      since: input.now,
      paymentId: input.paymentId,
      purchaseIntentId: null,
    },
  });
  await auditGranted(transaction, {
    membershipId: held.id,
    clientId: input.clientId,
    number: held.number,
    paymentId: input.paymentId,
    now: input.now,
  });
};
