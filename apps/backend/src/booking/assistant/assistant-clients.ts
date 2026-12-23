import { worksAtBranch } from '../staff-access';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import type { PlanSummary } from '../catalog/catalog-repository';
import type { ClassHistoryEntry } from '../class-history';
import type { ClientPhotoRef } from '../client/client-photo-of';
import type { UpcomingClientBooking } from '../client/client-bookings';
import {
  describeSubscription,
  type ClientFreezeSummary,
  type ClientSubscriptionSummary,
  type ClientSubscriptionView,
} from '../client/client-subscription';
import { BookingAccessDeniedError } from '../commands/create-booking';
import type { ClientContactRecord } from '../first-90-days/client-contact';
import type { InvoiceData } from '../payments/invoice-data/invoice-data';
import type { PaymentView } from '../payments/prisma-payment-commands';

export class ClientNotFoundError extends Error {
  constructor() {
    super('Client not found');
  }
}

// Booking reads the Account only to tell an activated Client from one whose
// invitation or verification is still pending; the details of that pending
// flow belong to System Identity.
export type ClientAccountStatus = 'active' | 'pending' | 'disabled';

export type AssistantClientSummary = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  accountStatus: ClientAccountStatus;
  photo: ClientPhotoRef;
  /** Only in a search: the last paused day, `YYYY-MM-DD`. */
  pausedUntil?: string | null;
  /** Only in a search: the day her paid Plan starts, with none in force. */
  planStartsOn?: string | null;
};

export type AssistantClientBooking = UpcomingClientBooking & {
  actionable: boolean;
};

/** What the ficha says about contacting her (staff pick E4 A). */
export type ClientContactSummary = {
  onContactList: boolean;
  lastContactedAt: Date | null;
  lastContactedByYou: boolean;
};

export type ClientOverview = {
  client: AssistantClientSummary;
  subscription: ClientSubscriptionView;
  nextBooking: UpcomingClientBooking | null;
  recentHistory: ClassHistoryEntry[];
  creditAvailableCentavos: number;
  /** Only for the roles that own the contact list (ADR-0102). */
  contact?: ClientContactSummary;
  /** A Plan payment waiting for the Administrator (test session, item 3). */
  pendingPayment?: { planName: string; submittedAt: Date };
};

export type PlanQuote = PlanSummary & {
  creditAppliedCentavos: number;
  amountDueCentavos: number;
};

export type PlanQuotes = {
  creditAvailableCentavos: number;
  plans: PlanQuote[];
};

export type AssistantCashPaymentResult = {
  payment: PaymentView;
  subscription: ClientSubscriptionSummary | null;
};

const searchLimit = 20;
const recentHistoryLength = 2;

type StaffIdentity = Extract<
  AuthenticatedPrincipal['identity'],
  { kind: 'staff' }
>;

// Assistants act for any Client; Administrators and the Coordinator cover
// every Branch (ADR-0102).
const requireAssistant = (principal: AuthenticatedPrincipal): StaffIdentity => {
  if (
    principal.identity.kind !== 'staff' ||
    (principal.identity.role !== 'assistant' &&
      principal.identity.role !== 'administrator' &&
      principal.identity.role !== 'coordinator')
  ) {
    throw new BookingAccessDeniedError();
  }
  return principal.identity;
};

// Staff usability 3.3 (owner, 2026-12-05): the Coordinator sells a Plan too,
// so she sees the price of what she sells; never payments, cash totals,
// salaries, or costs (changes ADR-0102/0108).
const requireSeller = (principal: AuthenticatedPrincipal): StaffIdentity =>
  requireAssistant(principal);

type ClientLookup = {
  findClient(clientId: string): Promise<AssistantClientSummary | null>;
};

const requireClient = async (
  clientId: string,
  dependencies: ClientLookup,
): Promise<AssistantClientSummary> => {
  const client = await dependencies.findClient(clientId);
  if (client === null) throw new ClientNotFoundError();
  return client;
};

export const searchClients = async (
  command: { query: string },
  dependencies: {
    principal: AuthenticatedPrincipal;
    search(input: {
      query: string;
      limit: number;
    }): Promise<AssistantClientSummary[]>;
  },
): Promise<AssistantClientSummary[]> => {
  requireAssistant(dependencies.principal);
  return dependencies.search({
    query: command.query.trim(),
    limit: searchLimit,
  });
};

export const readClientOverview = async (
  command: { clientId: string },
  dependencies: ClientLookup & {
    principal: AuthenticatedPrincipal;
    today: Date;
    now(): Date;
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
    findUpcoming(input: {
      clientId: string;
      from: Date;
    }): Promise<UpcomingClientBooking[]>;
    findAttendedBookings(clientId: string): Promise<ClassHistoryEntry[]>;
    readRenewalStartsOn?(clientId: string): Promise<string | null>;
    readFreeze?(subscriptionId: string): Promise<ClientFreezeSummary | null>;
    readContact?(clientId: string): Promise<ClientContactRecord>;
    readPendingPayment?(
      clientId: string,
    ): Promise<{ planName: string; submittedAt: Date } | null>;
  },
): Promise<ClientOverview> => {
  const identity = requireAssistant(dependencies.principal);
  const client = await requireClient(command.clientId, dependencies);
  // The contact list is the Coordinator's and the Administrator's (ADR-0102).
  const readsContact = identity.role !== 'assistant';
  const [subscription, upcoming, history, contact, pendingPayment] =
    await Promise.all([
      describeSubscription(client.id, dependencies),
      dependencies.findUpcoming({
        clientId: client.id,
        from: dependencies.now(),
      }),
      dependencies.findAttendedBookings(client.id),
      readsContact ? dependencies.readContact?.(client.id) : undefined,
      dependencies.readPendingPayment?.(client.id),
    ]);

  return {
    client,
    subscription,
    nextBooking: upcoming[0] ?? null,
    recentHistory: history.slice(0, recentHistoryLength),
    // Credit is retired (booking ADR-0009); store builds still read it.
    creditAvailableCentavos: 0,
    ...(pendingPayment === undefined || pendingPayment === null
      ? {}
      : { pendingPayment }),
    ...(contact === undefined
      ? {}
      : {
          contact: {
            onContactList: contact.onContactList,
            lastContactedAt: contact.lastContactedAt,
            lastContactedByYou:
              contact.lastContactedByAccountId !== null &&
              contact.lastContactedByAccountId ===
                dependencies.principal.accountId,
          },
        }),
  };
};

export const listAssistantClientBookings = async (
  command: { clientId: string },
  dependencies: ClientLookup & {
    principal: AuthenticatedPrincipal;
    now(): Date;
    findUpcoming(input: {
      clientId: string;
      from: Date;
    }): Promise<UpcomingClientBooking[]>;
  },
): Promise<AssistantClientBooking[]> => {
  const identity = requireAssistant(dependencies.principal);
  const client = await requireClient(command.clientId, dependencies);
  const upcoming = await dependencies.findUpcoming({
    clientId: client.id,
    from: dependencies.now(),
  });

  return upcoming.map((item) => ({
    ...item,
    actionable: worksAtBranch(identity, item.branchId),
  }));
};

export const listAssistantClientHistory = async (
  command: { clientId: string },
  dependencies: ClientLookup & {
    principal: AuthenticatedPrincipal;
    findAttendedBookings(clientId: string): Promise<ClassHistoryEntry[]>;
  },
): Promise<ClassHistoryEntry[]> => {
  requireAssistant(dependencies.principal);
  const client = await requireClient(command.clientId, dependencies);
  return dependencies.findAttendedBookings(client.id);
};

export const quotePlansForClient = async (
  command: { clientId: string },
  dependencies: ClientLookup & {
    principal: AuthenticatedPrincipal;
    listVisiblePlans(clientId: string): Promise<PlanSummary[]>;
  },
): Promise<PlanQuotes> => {
  requireSeller(dependencies.principal);
  const client = await requireClient(command.clientId, dependencies);
  const plans = await dependencies.listVisiblePlans(client.id);

  // Credit is retired (booking ADR-0009): every Plan costs its full price.
  return {
    creditAvailableCentavos: 0,
    plans: [...plans]
      .sort(
        (left, right) =>
          left.displayOrder - right.displayOrder ||
          left.id.localeCompare(right.id),
      )
      .map((plan) => ({
        ...plan,
        creditAppliedCentavos: 0,
        amountDueCentavos: plan.priceCentavos,
      })),
  };
};

export const recordAssistantCashPayment = async (
  command: {
    clientId: string;
    planId: string;
    branchId: string;
    startsOn?: string;
    idempotencyKey: string;
    invoiceData?: InvoiceData | null;
    expectedAmountCentavos?: number;
  },
  dependencies: {
    principal: AuthenticatedPrincipal;
    recordCashPayment(
      command: {
        clientId: string;
        planId: string;
        branchId: string;
        startsOn?: string;
        invoiceData: InvoiceData | null;
        expectedAmountCentavos?: number;
      },
      principal: AuthenticatedPrincipal,
      idempotencyKey: string,
    ): Promise<PaymentView>;
    findLatestSubscription(
      clientId: string,
    ): Promise<ClientSubscriptionSummary | null>;
  },
): Promise<AssistantCashPaymentResult> => {
  const payment = await dependencies.recordCashPayment(
    {
      clientId: command.clientId,
      planId: command.planId,
      branchId: command.branchId,
      ...(command.startsOn === undefined ? {} : { startsOn: command.startsOn }),
      invoiceData: command.invoiceData ?? null,
      ...(command.expectedAmountCentavos === undefined
        ? {}
        : { expectedAmountCentavos: command.expectedAmountCentavos }),
    },
    dependencies.principal,
    command.idempotencyKey,
  );
  const subscription = await dependencies.findLatestSubscription(
    command.clientId,
  );

  return { payment, subscription };
};
