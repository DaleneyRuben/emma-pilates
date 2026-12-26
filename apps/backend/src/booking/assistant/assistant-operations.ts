import type { PrismaClient } from '../../generated/prisma/client';
import { boliviaDate } from '../../time/bolivia-time';
import { createCatalogRepository } from '../catalog/prisma-catalog-repository';
import { toSubscriptionSummary } from '../client/client-subscription';
import { readPlanPauses } from '../health-pause/live-pauses';
import { clientSubscriptionFreezeReads } from '../client/client-subscription-freeze-reads';
import { readClientContact } from '../first-90-days/client-contact';
import { createPrismaContactAlerts } from '../first-90-days/prisma-contact-alerts';
import type { PaymentCommands } from '../payments/prisma-payment-commands';
import { priceFounderPlanList } from '../payments/founder-plan-quote';
import { readPlanStarts } from './plan-starts';
import { readRenewalStartsOn } from '../payments/prisma-start-date-allocation';
import {
  listAssistantClientBookings,
  listAssistantClientHistory,
  quotePlansForClient,
  readClientOverview,
  recordAssistantCashPayment,
  searchClients,
} from './assistant-clients';
import type { AssistantClientOperations } from './assistant.controller';
import { createAssistantClientRepository } from './prisma-assistant-client-repository';

// Composes the Assistant use cases over the Booking repositories and the
// payment commands; every operation receives the authenticated principal.
export const createAssistantClientOperations = (input: {
  prisma: PrismaClient;
  payments: Pick<
    PaymentCommands,
    'recordCashPayment' | 'recordFrontDeskTransfer'
  >;
  now(): Date;
}): AssistantClientOperations => {
  const catalog = createCatalogRepository(input.prisma);
  const clients = createAssistantClientRepository(input.prisma);
  const contactAlerts = createPrismaContactAlerts(input.prisma, () =>
    input.now(),
  );
  const subscriptions = {
    findActiveSubscription: (clientId: string, onDate: Date) =>
      catalog
        .findActiveSubscription(clientId, onDate)
        .then(toSubscriptionSummary),
    findFutureSubscription: (clientId: string, after: Date) =>
      catalog
        .findFutureSubscription(clientId, after)
        .then(toSubscriptionSummary),
    findLatestSubscription: (clientId: string) =>
      catalog.findLatestSubscription(clientId).then(toSubscriptionSummary),
  };

  return {
    search: (command, principal) =>
      searchClients(command, {
        principal,
        search: async (query) => {
          const found = await clients.searchClients(query);
          const ids = found.map((client) => client.id);
          const today = boliviaDate(input.now());
          const [paused, toStart] = await Promise.all([
            readPlanPauses(input.prisma, ids, today),
            readPlanStarts(input.prisma, ids, today),
          ]);
          return found.map((client) => {
            const pause = paused.get(client.id);
            return {
              ...client,
              pausedUntil:
                pause?.running === true
                  ? pause.endsOn.toISOString().slice(0, 10)
                  : null,
              planStartsOn: toStart.get(client.id) ?? null,
            };
          });
        },
      }),
    overview: (command, principal) =>
      readClientOverview(command, {
        principal,
        today: boliviaDate(input.now()),
        now: () => input.now(),
        findClient: (clientId) => clients.findClient(clientId),
        ...subscriptions,
        findUpcoming: (range) => catalog.findUpcomingClientBookings(range),
        findAttendedBookings: (clientId) =>
          catalog.findAttendedBookings(clientId),
        readRenewalStartsOn: (clientId) =>
          readRenewalStartsOn(input.prisma, clientId, input.now()),
        // FIX-090: the ficha shows the plan's Freeze (audit C3).
        readFreeze: clientSubscriptionFreezeReads(input.prisma, () =>
          input.now(),
        ).readFreeze,
        // Test session (item 3): a Plan payment still in review.
        readPendingPayment: async (clientId) => {
          const payment = await input.prisma.payment.findFirst({
            where: { clientId, kind: 'PLAN', state: 'PENDING' },
            orderBy: [{ submittedAt: 'desc' }, { id: 'desc' }],
            select: { planNameSnapshot: true, submittedAt: true },
          });
          return payment === null
            ? null
            : {
                planName: payment.planNameSnapshot,
                submittedAt: payment.submittedAt,
              };
        },
        // Staff pick E4 A: the Coordinator's last contact and Para contactar.
        readContact: (clientId) =>
          readClientContact(clientId, {
            now: () => input.now(),
            today: boliviaDate,
            findOpen: contactAlerts.findOpen,
            findLastContact: contactAlerts.findLastContact,
          }),
      }),
    bookings: (command, principal) =>
      listAssistantClientBookings(command, {
        principal,
        now: () => input.now(),
        findClient: (clientId) => clients.findClient(clientId),
        findUpcoming: (range) => catalog.findUpcomingClientBookings(range),
      }),
    history: (command, principal) =>
      listAssistantClientHistory(command, {
        principal,
        findClient: (clientId) => clients.findClient(clientId),
        findAttendedBookings: (clientId) =>
          catalog.findAttendedBookings(clientId),
      }),
    planQuotes: (command, principal) =>
      quotePlansForClient(command, {
        principal,
        findClient: (clientId) => clients.findClient(clientId),
        listVisiblePlans: async (clientId) =>
          priceFounderPlanList(
            input.prisma,
            clientId,
            await catalog.listVisiblePlans(),
            input.now(),
          ),
      }),
    recordCashPayment: (command, principal, idempotencyKey) =>
      recordAssistantCashPayment(
        { ...command, idempotencyKey },
        {
          principal,
          recordCashPayment: (cash, actor, key) =>
            input.payments.recordCashPayment(cash, actor, key),
          findLatestSubscription: subscriptions.findLatestSubscription,
        },
      ),
    recordFrontDeskTransfer: (command, principal, idempotencyKey) =>
      input.payments.recordFrontDeskTransfer(
        command,
        principal,
        idempotencyKey,
      ),
  };
};
