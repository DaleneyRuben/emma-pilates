import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import type { SubscriptionSummary } from '../catalog/catalog-repository';
import { BookingAccessDeniedError } from '../commands/create-booking';
import {
  addOpenDaysToStart,
  noClosedDays,
  openDaysIn,
  type ClosedDays,
} from '../studio-closures/closed-days';
import { nameInitials } from './name-initials';

export type ClientSubscriptionSummary = {
  id: string;
  planName: string;
  originalClassAllowance: number;
  remainingClassAllowance: number;
  startsOn: Date;
  endsOn: Date;
  /** «Clases extra: 1 · Regalo de bienvenida», or null when none remain. */
  extraClassesLine: string | null;
  /** Classes left this week. Null when the Plan has no cap. */
  /** Live extra classes on top of the allowance (walkthrough n.º 61). */
  extraClasses?: number;
  /** Set on a Guest Pass (walkthrough n.º 56); its class, once used, and its host (n.º 19). */
  guestPass?: { usedClassStartsAt: Date | null; hostName?: string } | null;
};

const firstName = (name: string): string => name.trim().split(/\s+/)[0] ?? '';

// The transport shape of a Guest Pass: absent on a Plan.
export const guestPassField = (
  guestPass: ClientSubscriptionSummary['guestPass'],
): {
  guestPass?: {
    usedClassStartsAt: string | null;
    hostFirstName?: string;
    hostInitials?: string;
  };
} =>
  guestPass == null
    ? {}
    : {
        guestPass: {
          usedClassStartsAt: guestPass.usedClassStartsAt?.toISOString() ?? null,
          ...(guestPass.hostName === undefined
            ? {}
            : {
                hostFirstName: firstName(guestPass.hostName),
                hostInitials: nameInitials(guestPass.hostName),
              }),
        },
      };

const civil = (date: Date): string => date.toISOString().slice(0, 10);

// One Subscription summary in its transport shape: civil dates, and the Guest
// Pass only when it is one.
export const toSubscriptionSummaryTransport = ({
  guestPass,
  ...summary
}: ClientSubscriptionSummary) => ({
  ...summary,
  startsOn: civil(summary.startsOn),
  endsOn: civil(summary.endsOn),
  ...guestPassField(guestPass),
});

export const toSubscriptionSummary = (
  subscription: SubscriptionSummary | null,
): ClientSubscriptionSummary | null =>
  subscription === null
    ? null
    : {
        id: subscription.id,
        planName: subscription.planNameSnapshot,
        originalClassAllowance: subscription.originalClassAllowance,
        remainingClassAllowance: subscription.remainingClassAllowance,
        startsOn: subscription.startsOn,
        endsOn: subscription.endsOn,
        extraClassesLine: subscription.extraClassesLine,
        extraClasses: subscription.extraClasses,
      };

export type ClientSubscriptionStatus =
  'active' | 'expiring_soon' | 'expired' | 'none';

export type ClientFreezeSummary = {
  id: string;
  state: 'requested' | 'approved' | 'refused' | 'withdrawn';
  startsOn: string;
  endsOn: string;
  /** Her next plan's start, before and after the approval. */
  nextPlanStartsOn?: string;
  nextPlanStartsOnAfter?: string;
};

/**
 * Booking ADR-0015 (follow-up 331): an Observation holds her Plan until she
 * sends a new receipt and it is approved.
 */
export type ClientPause = {
  paymentId: string;
  reason: string;
  observedAt: string;
  amountDueCentavos: number;
  regularization: 'awaiting_receipt' | 'in_review' | 'rejected';
  rejectionReason?: string;
};

/** An observed Payment, wherever its Plan is. */
export type ClientObservedPayment = ClientPause & { planName: string };

export type ClientSubscriptionView = {
  status: ClientSubscriptionStatus;
  /**
   * Nothing is in force and `subscription` is a paid Plan whose start is
   * still ahead. `status` then reads `active`, the word builds up to 1.7.0
   * know for a Plan she can book with.
   */
  startsLater?: true;
  subscription: ClientSubscriptionSummary | null;
  nextSubscription: ClientSubscriptionSummary | null;
  founderRenewalDeadline: string | null;
  freeze: ClientFreezeSummary | null;
  /** Her other pauses still ahead, in any plan. */
  otherPauses?: ClientOtherPause[];
  canRequestFreeze: boolean;
  /** Set while a Plan bought now starts after the current one, unchosen. */
  renewalStartsOn?: string;
  /**
   * The start of a next plan already queued (bought, or a transfer in
   * review). A Freeze must end the current plan before it (finding 51).
   */
  queuedPlanStartsOn?: string;
  /** The next plan no longer caps a Freeze: an approval moves it. */
  freezeMovesNextPlan?: true;
  /** With no Plan: her friend's code gave her no free class (n.º 22, C02j). */
  inactiveInvite?: { hostFirstName: string };
  /** Follow-up 331: an Observation holds the current Plan. */
  pause?: ClientPause;
  /** The observed Payments of her other Plans: the next one, or one over. */
  otherObservedPayments?: ClientObservedPayment[];
  /** Follow-up 331: the expired Plan's sale was voided on this date. */
  voidedOn?: string;
  /** The Plan in force has no classes left and she can renew it today. */
  classesRanOut?: true;
  /** With `startsLater`: the last Plan that ended before it. */
  previousPlan?: PreviousPlan;
};

/** Never says which kind of pause it is. */
export type ClientOtherPause = { startsOn: string; endsOn: string };

export type PreviousPlan = { planName: string; endsOn: string };

/** `followsFreeze`: paid, so an approved Freeze moves it. */
export type QueuedPlanStart = { startsOn: string; followsFreeze: boolean };

type LoadClientSubscriptionDependencies = {
  principal: AuthenticatedPrincipal;
  readObservedPayments?(clientId: string): Promise<ClientObservedPayment[]>;
  today: Date;
  findActiveSubscription(
    clientId: string,
    onDate: Date,
  ): Promise<ClientSubscriptionSummary | null>;
  findLatestSubscription(
    clientId: string,
  ): Promise<ClientSubscriptionSummary | null>;
  findFutureSubscription(
    clientId: string,
    after: Date,
  ): Promise<ClientSubscriptionSummary | null>;
  readFounderRenewalDeadline?(clientId: string): Promise<string | null>;
  readFreeze?(subscriptionId: string): Promise<ClientFreezeSummary | null>;
  readOtherPauses?(
    clientId: string,
    shown: ClientFreezeSummary | null,
  ): Promise<ClientOtherPause[]>;
  readClosedDays?(): Promise<ClosedDays>;
  readPlanDurationDays?(subscriptionId: string): Promise<number | null>;
  readRenewalStartsOn?(clientId: string): Promise<string | null>;
  readQueuedPlanStart?(
    clientId: string,
    after: Date,
  ): Promise<QueuedPlanStart | null>;
  readInactiveInvite?(
    clientId: string,
  ): Promise<{ hostFirstName: string } | null>;
  readPause?(subscriptionId: string): Promise<ClientPause | null>;
  readClassesRanOut?(subscriptionId: string): Promise<boolean>;
  readVoidedOn?(subscriptionId: string): Promise<string | null>;
  readPreviousPlan?(
    clientId: string,
    today: Date,
  ): Promise<PreviousPlan | null>;
};

// The renewal reminder is sent 3 days before the paid-through date.
const renewalReminderDays = 3;
const dayMilliseconds = 24 * 60 * 60 * 1_000;

type SubscriptionLookup = {
  today: Date;
  findActiveSubscription(
    clientId: string,
    onDate: Date,
  ): Promise<ClientSubscriptionSummary | null>;
  findLatestSubscription(
    clientId: string,
  ): Promise<ClientSubscriptionSummary | null>;
  findFutureSubscription(
    clientId: string,
    after: Date,
  ): Promise<ClientSubscriptionSummary | null>;
  readFounderRenewalDeadline?(clientId: string): Promise<string | null>;
  readFreeze?(subscriptionId: string): Promise<ClientFreezeSummary | null>;
  readOtherPauses?(
    clientId: string,
    shown: ClientFreezeSummary | null,
  ): Promise<ClientOtherPause[]>;
  readClosedDays?(): Promise<ClosedDays>;
  readPlanDurationDays?(subscriptionId: string): Promise<number | null>;
  readRenewalStartsOn?(clientId: string): Promise<string | null>;
  readQueuedPlanStart?(
    clientId: string,
    after: Date,
  ): Promise<QueuedPlanStart | null>;
  readInactiveInvite?(
    clientId: string,
  ): Promise<{ hostFirstName: string } | null>;
  readPause?(subscriptionId: string): Promise<ClientPause | null>;
  readClassesRanOut?(subscriptionId: string): Promise<boolean>;
  readVoidedOn?(subscriptionId: string): Promise<string | null>;
  readPreviousPlan?(
    clientId: string,
    today: Date,
  ): Promise<PreviousPlan | null>;
};

// Requested: what approving it would do. Approved: what it did, unless
// something else has moved, voided or started that plan since.
const withNextPlanStart = (
  freeze: ClientFreezeSummary | null,
  queuedPlanStartsOn: string | null,
  closed: ClosedDays,
): ClientFreezeSummary | null => {
  if (freeze === null) return null;
  const { nextPlanStartsOn, nextPlanStartsOnAfter, ...own } = freeze;
  if (queuedPlanStartsOn === null) return own;
  if (freeze.state === 'requested') {
    const day = (text: string) => new Date(`${text}T00:00:00.000Z`);
    const days = openDaysIn(
      { startsOn: day(freeze.startsOn), endsOn: day(freeze.endsOn) },
      closed,
    );
    return {
      ...own,
      nextPlanStartsOn: queuedPlanStartsOn,
      nextPlanStartsOnAfter: addOpenDaysToStart(
        day(queuedPlanStartsOn),
        days,
        closed,
      )
        .toISOString()
        .slice(0, 10),
    };
  }
  return nextPlanStartsOnAfter === queuedPlanStartsOn
    ? { ...own, nextPlanStartsOn, nextPlanStartsOnAfter }
    : own;
};

const otherPausesOf = async (
  clientId: string,
  shown: ClientFreezeSummary | null,
  dependencies: SubscriptionLookup,
): Promise<Pick<ClientSubscriptionView, 'otherPauses'>> => {
  const otherPauses =
    (await dependencies.readOtherPauses?.(clientId, shown)) ?? [];
  return otherPauses.length === 0 ? {} : { otherPauses };
};

// Bought for opening day, or between a Plan that ended and the next one. The
// same Plan is also the next one: a build up to 1.7.0 then says which day it
// starts and offers no second purchase, which the API would refuse.
const describePlanToStart = async (
  clientId: string,
  dependencies: SubscriptionLookup,
): Promise<ClientSubscriptionView | null> => {
  const toStart = await dependencies.findFutureSubscription(
    clientId,
    dependencies.today,
  );
  if (toStart == null) return null;
  const freeze = (await dependencies.readFreeze?.(toStart.id)) ?? null;
  const pause = (await dependencies.readPause?.(toStart.id)) ?? null;
  const previousPlan =
    (await dependencies.readPreviousPlan?.(clientId, dependencies.today)) ??
    null;
  return {
    status: 'active',
    startsLater: true,
    subscription: toStart,
    // A Guest Pass has its own card and is never «tu próximo plan».
    nextSubscription:
      toStart.guestPass == null
        ? toStart
        : await dependencies.findFutureSubscription(clientId, toStart.startsOn),
    founderRenewalDeadline: null,
    freeze,
    ...(await otherPausesOf(clientId, freeze, dependencies)),
    canRequestFreeze: false,
    ...(pause === null ? {} : { pause }),
    ...(previousPlan === null ? {} : { previousPlan }),
  };
};

export const describeSubscription = async (
  clientId: string,
  dependencies: SubscriptionLookup,
): Promise<ClientSubscriptionView> => {
  const active = await dependencies.findActiveSubscription(
    clientId,
    dependencies.today,
  );

  if (active !== null) {
    const daysLeft =
      (active.endsOn.getTime() - dependencies.today.getTime()) /
      dayMilliseconds;

    const next = await dependencies.findFutureSubscription(
      clientId,
      dependencies.today,
    );
    const freeze = (await dependencies.readFreeze?.(active.id)) ?? null;
    const pause = (await dependencies.readPause?.(active.id)) ?? null;
    const durationDays =
      (await dependencies.readPlanDurationDays?.(active.id)) ?? 0;
    const renewalStartsOn =
      (await dependencies.readRenewalStartsOn?.(clientId)) ?? null;
    const ranOut =
      active.remainingClassAllowance === 0 &&
      (await dependencies.readClassesRanOut?.(active.id)) === true;
    const queued =
      (await dependencies.readQueuedPlanStart?.(clientId, active.endsOn)) ??
      null;
    return {
      status: daysLeft <= renewalReminderDays ? 'expiring_soon' : 'active',
      subscription: active,
      nextSubscription: next,
      founderRenewalDeadline:
        (await dependencies.readFounderRenewalDeadline?.(clientId)) ?? null,
      freeze: withNextPlanStart(
        freeze,
        queued?.followsFreeze === true ? queued.startsOn : null,
        (await dependencies.readClosedDays?.()) ?? noClosedDays,
      ),
      ...(await otherPausesOf(clientId, freeze, dependencies)),
      // booking ADR-0010: a refused or withdrawn Freeze does not count; she
      // may ask again.
      // Booking ADR-0015: no Freeze while an Observation holds the Plan.
      canRequestFreeze:
        pause === null &&
        durationDays >= 90 &&
        (freeze === null ||
          freeze.state === 'refused' ||
          freeze.state === 'withdrawn'),
      ...(renewalStartsOn === null ? {} : { renewalStartsOn }),
      ...(queued === null
        ? {}
        : {
            queuedPlanStartsOn: queued.startsOn,
            ...(queued.followsFreeze
              ? { freezeMovesNextPlan: true as const }
              : {}),
          }),
      ...(pause === null ? {} : { pause }),
      ...(ranOut ? { classesRanOut: true as const } : {}),
    };
  }

  const toStart = await describePlanToStart(clientId, dependencies);
  if (toStart !== null) return toStart;

  const latest = await dependencies.findLatestSubscription(clientId);
  const inactiveInvite =
    latest === null
      ? ((await dependencies.readInactiveInvite?.(clientId)) ?? null)
      : null;
  const voidedOn =
    latest === null
      ? null
      : ((await dependencies.readVoidedOn?.(latest.id)) ?? null);

  return latest === null
    ? {
        status: 'none',
        subscription: null,
        nextSubscription: null,
        founderRenewalDeadline: null,
        freeze: null,
        canRequestFreeze: false,
        ...(inactiveInvite === null ? {} : { inactiveInvite }),
      }
    : {
        status: 'expired',
        subscription: latest,
        nextSubscription: null,
        founderRenewalDeadline:
          (await dependencies.readFounderRenewalDeadline?.(clientId)) ?? null,
        freeze: null,
        canRequestFreeze: false,
        ...(voidedOn === null ? {} : { voidedOn }),
      };
};

export const loadClientSubscription = async (
  dependencies: LoadClientSubscriptionDependencies,
): Promise<ClientSubscriptionView> => {
  if (dependencies.principal.identity.kind !== 'client') {
    throw new BookingAccessDeniedError();
  }

  const { clientId } = dependencies.principal.identity;
  const view = await describeSubscription(clientId, dependencies);
  const observed = (await dependencies.readObservedPayments?.(clientId)) ?? [];
  const otherObservedPayments = observed.filter(
    ({ paymentId }) => paymentId !== view.pause?.paymentId,
  );
  return otherObservedPayments.length === 0
    ? view
    : { ...view, otherObservedPayments };
};
