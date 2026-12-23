import type { Prisma, PrismaClient } from '../../generated/prisma/client';
import {
  PaymentMethod,
  PaymentState,
  SessionState,
  SubscriptionState,
} from '../../generated/prisma/enums';
import type {
  NewNotification,
  NotificationRecorder,
} from '../../notifications/prisma-notification-store';
import { reachableDevice } from '../../notifications/push/reachable-device';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import {
  addCivilDays,
  boliviaDate,
  boliviaInstant,
} from '../../time/bolivia-time';
import { civilListDate } from '../../time/list-moment';
import { recordAdministratorAudit } from '../administration/administration-audit';
import { requireAdministrator } from '../administration/administration-errors';
import { clientPhotoOf, type ClientPhotoRef } from '../client/client-photo-of';
import { createSaleTransaction } from '../payments/sale-transactions';
import { BookingAnnouncementError } from './booking-announcement-error';
import { readBookingOpening } from './booking-opening';
import { readBookingWindowDays } from './prisma-studio-settings';
import { saveNextVersion } from './save-next-version';
import { bookingOpensOn } from './studio-settings';

type Client = Prisma.TransactionClient | PrismaClient;

export type BookingAnnouncement = {
  /** Null unless the Opening Date is ahead and booking waited, or waits, for it. */
  openingDate: string | null;
  announcedAt: Date | null;
  firstWeekClasses: number;
  /** Who bought and is told, or was told once announced. */
  buyers: number;
  /** Those of them no phone notice reaches. */
  withoutNotices: {
    clientId: string;
    name: string;
    photo: ClientPhotoRef;
    phone: string | null;
  }[];
};

const nothingToAnnounce: BookingAnnouncement = {
  openingDate: null,
  announcedAt: null,
  firstWeekClasses: 0,
  buyers: 0,
  withoutNotices: [],
};

const eventKey = (clientId: string) => `booking-opened:${clientId}`;

// A Client with a confirmed Plan that has not started, whose Account works.
// A transfer still in review is not told: hers opens once it is confirmed.
const toTell = (today: Date): Prisma.AccountWhereInput => ({
  deletedAt: null,
  disabledAt: null,
  storeReview: false,
  client: {
    deletedAt: null,
    subscriptions: {
      some: {
        state: SubscriptionState.ACTIVE,
        endedByVoid: false,
        startsOn: { gt: today },
        payment: {
          state: PaymentState.CONFIRMED,
          method: { not: PaymentMethod.COURTESY },
        },
      },
    },
  },
});

const wasTold: Prisma.AccountWhereInput = {
  deletedAt: null,
  disabledAt: null,
  client: { deletedAt: null },
  notifications: { some: { type: 'booking_opened' } },
};

/**
 * What the notice says (owner, 2026-12-23): who can book a class of her Plan
 * today is told so; anybody else, the day Inicio shows her.
 */
const wordsFor = (
  planStartsOn: Date,
  input: { today: Date; openingDate: Date; windowDays: number },
): Pick<NewNotification, 'title' | 'message' | 'destination'> => {
  const opens = `Abrimos el ${civilListDate(input.openingDate)}.`;
  const bookableFrom = bookingOpensOn(planStartsOn, input.windowDays);
  return bookableFrom <= input.today
    ? {
        title: 'Ya puedes reservar tu primera clase',
        message: `${opens} Elige tu horario.`,
        destination: { type: 'booking', id: null },
      }
    : {
        title: `Podrás reservar desde el ${civilListDate(bookableFrom)}`,
        message: `${opens} Tu plan empieza el ${civilListDate(planStartsOn)}.`,
        destination: { type: 'subscription', id: null },
      };
};

// Every buyer's notice is written in it, a few queries each.
const announcementMilliseconds = 60_000;

const firstWeekClasses = (client: Client, openingDate: Date) =>
  client.session.count({
    where: {
      state: SessionState.SCHEDULED,
      startsAt: {
        gte: boliviaInstant(openingDate, 0),
        lt: boliviaInstant(addCivilDays(openingDate, 7), 0),
      },
      branch: { archivedAt: null, storeReview: false },
    },
  });

const readAnnouncement = async (
  client: Client,
  now: Date,
): Promise<BookingAnnouncement> => {
  const opening = await readBookingOpening(client, now);
  const { openingDate, announcedAt } = opening;
  const today = boliviaDate(now);
  if (
    openingDate === null ||
    openingDate <= today ||
    (opening.open && announcedAt === null)
  ) {
    return nothingToAnnounce;
  }
  const accounts = await client.account.findMany({
    where: announcedAt === null ? toTell(today) : wasTold,
    orderBy: [{ client: { name: 'asc' } }, { id: 'asc' }],
    select: {
      client: {
        select: {
          id: true,
          name: true,
          phone: true,
          profileImageAssetId: true,
        },
      },
      devices: {
        where: { expoPushToken: { not: null }, ...reachableDevice(now) },
        select: { id: true },
        take: 1,
      },
    },
  });
  return {
    openingDate: openingDate.toISOString().slice(0, 10),
    announcedAt,
    firstWeekClasses: await firstWeekClasses(client, openingDate),
    buyers: accounts.length,
    withoutNotices: accounts.flatMap(({ client: buyer, devices }) =>
      buyer === null || devices.length > 0
        ? []
        : [
            {
              clientId: buyer.id,
              name: buyer.name,
              photo: clientPhotoOf(buyer.profileImageAssetId),
              phone: buyer.phone,
            },
          ],
    ),
  };
};

/**
 * Booking ADR-0022 (owner, 2026-12-23): an Administrator, and nobody else,
 * opens booking before the Opening Date and tells everybody who bought, once.
 */
export const createBookingAnnouncement = (
  prisma: PrismaClient,
  dependencies: { now: () => Date; recordNotification: NotificationRecorder },
  inSaleTransaction = createSaleTransaction(prisma, {
    timeout: announcementMilliseconds,
  }),
) => ({
  read: async (
    principal: AuthenticatedPrincipal,
  ): Promise<BookingAnnouncement> => {
    requireAdministrator(principal);
    return readAnnouncement(prisma, dependencies.now());
  },

  announce: async (
    principal: AuthenticatedPrincipal,
  ): Promise<BookingAnnouncement> => {
    const actor = requireAdministrator(principal);
    // One after another, as the sales (ADR-0117): the second Administrator
    // finds it announced, and a Plan is either told now or sold once open.
    return inSaleTransaction(async (transaction) => {
      const now = dependencies.now();
      const before = await readAnnouncement(transaction, now);
      if (before.announcedAt !== null) return before;
      if (before.openingDate === null) {
        throw new BookingAnnouncementError('booking_already_open');
      }
      if (before.firstWeekClasses === 0) {
        throw new BookingAnnouncementError('no_classes_in_first_week');
      }
      const saved = await saveNextVersion(transaction, {
        accountId: actor.accountId,
        at: now,
        announces: true,
      });
      const openingDate = new Date(`${before.openingDate}T00:00:00.000Z`);
      const today = boliviaDate(now);
      const windowDays = await readBookingWindowDays(transaction);
      const accounts = await transaction.account.findMany({
        where: toTell(today),
        orderBy: { id: 'asc' },
        select: {
          id: true,
          clientId: true,
          client: {
            select: {
              // The first one that covers a class decides, free access too.
              subscriptions: {
                where: {
                  state: SubscriptionState.ACTIVE,
                  endedByVoid: false,
                  endsOn: { gte: openingDate },
                },
                orderBy: { startsOn: 'asc' },
                select: { startsOn: true },
                take: 1,
              },
            },
          },
        },
      });
      for (const account of accounts) {
        await dependencies.recordNotification(transaction, {
          accountId: account.id,
          category: 'announcement',
          type: 'booking_opened',
          ...wordsFor(
            account.client?.subscriptions[0]?.startsOn ?? openingDate,
            { today, openingDate, windowDays },
          ),
          businessEventKey: eventKey(account.clientId ?? account.id),
          occurredAt: now,
        });
      }
      await recordAdministratorAudit(transaction, actor, {
        actionCode: 'studio_settings.booking_announced',
        targetType: 'studio_settings',
        targetId: saved.id,
        metadata: {
          version: saved.version,
          openingDate: before.openingDate,
          clientsNotified: accounts.length,
        },
        occurredAt: now,
      });
      return readAnnouncement(transaction, now);
    });
  },
});

export type BookingAnnouncementOperations = ReturnType<
  typeof createBookingAnnouncement
>;
