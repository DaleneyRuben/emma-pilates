import {
  AttendanceOutcome,
  BookingState,
  PaymentMethod,
  PaymentState,
  type Prisma,
  type PrismaClient,
} from '../../generated/prisma/client';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import {
  addCivilDays,
  boliviaDate,
  boliviaInstant,
} from '../../time/bolivia-time';
import { requireOperations } from '../administration/administration-errors';
import { clientPhotoOf } from '../client/client-photo-of';
import { clientsInHealthPause } from '../health-pause/live-pauses';
import {
  realPlanSaleWhere,
  storeReviewExclusion,
} from '../payments/real-plan-sale';
import {
  monthStart,
  firstClassList,
  listedDays,
  type FirstClassCandidate,
  type FirstClassList,
  type MarkedClass,
} from './first-class-list';

const markedClassSelect = {
  session: {
    select: {
      startsAt: true,
      classType: { select: { name: true } },
      trainer: { select: { name: true } },
    },
  },
  attendanceRecord: { select: { outcome: true } },
  subscription: {
    select: {
      guestPasses: {
        where: { deletedAt: null },
        select: { host: { select: { name: true } } },
      },
      payment: {
        select: {
          method: true,
          planPriceCentavos: true,
          classAllowanceSnapshot: true,
          state: true,
        },
      },
    },
  },
} as const satisfies Prisma.BookingSelect;

const notASale: PaymentState[] = [PaymentState.REJECTED, PaymentState.VOIDED];

const paidOrigin = (
  payment: {
    method: PaymentMethod;
    planPriceCentavos: number;
    classAllowanceSnapshot: number;
    state: PaymentState;
  } | null,
): MarkedClass['origin'] => {
  if (
    payment === null ||
    payment.method === PaymentMethod.COURTESY ||
    payment.planPriceCentavos === 0
  ) {
    return 'courtesy';
  }
  // Attendance outlives a voided sale, but nobody paid for that class.
  return payment.classAllowanceSnapshot === 1 &&
    !notASale.includes(payment.state)
    ? 'single_class'
    : 'other';
};

const toMarkedClass = (
  booking: Prisma.BookingGetPayload<{ select: typeof markedClassSelect }>,
): MarkedClass => {
  const { guestPasses, payment } = booking.subscription;
  return {
    startsAt: booking.session.startsAt,
    attended: booking.attendanceRecord?.outcome === AttendanceOutcome.ATTENDED,
    origin: guestPasses.length > 0 ? 'guest' : paidOrigin(payment),
    hostName: guestPasses[0]?.host.name ?? null,
    classTypeName: booking.session.classType.name,
    trainerName: booking.session.trainer.name,
  };
};

const latest = (...dates: (Date | null | undefined)[]): Date | null =>
  dates.reduce<Date | null>(
    (last, date) => (date && (last === null || date > last) ? date : last),
    null,
  );

const boughtPlan: Prisma.PaymentWhereInput = {
  ...realPlanSaleWhere,
  state: { notIn: notASale },
};

/** «Primera clase», for the Administrator and the Coordinator. */
export const createPrismaFirstClass = (
  prisma: PrismaClient,
  dependencies: {
    now: () => Date;
    /** Who is in «Compras sin terminar» now: one person, one list. */
    withUnfinishedPurchase: (
      principal: AuthenticatedPrincipal,
    ) => Promise<ReadonlySet<string>>;
  },
) => {
  const readCandidates = async (
    now: Date,
    onAnotherList: ReadonlySet<string>,
  ): Promise<FirstClassCandidate[]> => {
    const today = boliviaDate(now);
    // 30 days back always reaches the first day of this month too.
    const since = boliviaInstant(addCivilDays(today, -listedDays), 0);
    const rows = await prisma.client.findMany({
      where: {
        deletedAt: null,
        ...storeReviewExclusion.client,
        // Who has a Plan and came before this month is neither listed nor
        // counted, so nobody reads all her classes.
        AND: {
          NOT: {
            payments: { some: boughtPlan },
            bookings: {
              some: {
                state: BookingState.BOOKED,
                attendanceRecord: {
                  is: { outcome: AttendanceOutcome.ATTENDED },
                },
                session: {
                  startsAt: { lt: boliviaInstant(monthStart(today), 0) },
                },
              },
            },
          },
        },
        bookings: {
          some: {
            state: BookingState.BOOKED,
            attendanceRecord: { isNot: null },
            session: { startsAt: { gte: since } },
          },
        },
      },
      select: {
        id: true,
        name: true,
        phone: true,
        profileImageAssetId: true,
        bookings: {
          where: {
            state: BookingState.BOOKED,
            attendanceRecord: { isNot: null },
          },
          orderBy: [{ session: { startsAt: 'asc' } }, { id: 'asc' }],
          select: markedClassSelect,
        },
        payments: {
          where: boughtPlan,
          take: 1,
          select: { id: true },
        },
        contactAlerts: {
          where: { deletedAt: null, contactedAt: { not: null } },
          orderBy: { contactedAt: 'desc' },
          take: 1,
          select: { contactedAt: true },
        },
        contacts: {
          where: { deletedAt: null },
          orderBy: { contactedAt: 'desc' },
          take: 1,
          select: { contactedAt: true },
        },
        purchaseIntents: {
          where: { contactedAt: { not: null } },
          orderBy: { contactedAt: 'desc' },
          take: 1,
          select: { contactedAt: true },
        },
      },
    });
    const clientIds = rows.map((row) => row.id);
    const [paused, upcoming] = await Promise.all([
      clientsInHealthPause(prisma, clientIds, today),
      prisma.booking.findMany({
        where: {
          clientId: { in: clientIds },
          state: BookingState.BOOKED,
          attendanceRecord: { is: null },
          session: { startsAt: { gte: since } },
        },
        distinct: ['clientId'],
        select: { clientId: true },
      }),
    ]);
    const withUpcoming = new Set(upcoming.map((row) => row.clientId));
    return rows.map((row) => ({
      clientId: row.id,
      name: row.name,
      photo: clientPhotoOf(row.profileImageAssetId),
      phone: row.phone,
      classes: row.bookings.map(toMarkedClass),
      boughtPlan: row.payments.length > 0,
      hasUpcomingClass: withUpcoming.has(row.id),
      lastContactedAt: latest(
        row.contactAlerts[0]?.contactedAt,
        row.contacts[0]?.contactedAt,
        row.purchaseIntents[0]?.contactedAt,
      ),
      paused: paused.has(row.id),
      onAnotherList: onAnotherList.has(row.id),
    }));
  };

  return {
    list: async (
      principal: AuthenticatedPrincipal,
      buying?: ReadonlySet<string>,
    ): Promise<FirstClassList> => {
      requireOperations(principal);
      const now = dependencies.now();
      const candidates = await readCandidates(
        now,
        buying ?? (await dependencies.withUnfinishedPurchase(principal)),
      );
      return firstClassList(candidates, boliviaDate(now));
    },
  };
};

export type FirstClass = ReturnType<typeof createPrismaFirstClass>;
