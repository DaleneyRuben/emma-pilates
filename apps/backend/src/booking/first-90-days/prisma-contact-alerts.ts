import { boliviaDate } from '../../time/bolivia-time';
import { readCoveredSince } from './prisma-covered-since';
import { realPlanWhere } from './prisma-plan-contact-alerts';
import { randomUUID } from 'node:crypto';
import type { PrismaClient } from '../../generated/prisma/client';
import { coveredPlan } from './covered-plan';
import {
  AuditActorKind,
  AuditOutcome,
  BookingState,
  ContactAlertReason as PrismaContactAlertReason,
  FreezeState,
  PaymentState,
} from '../../generated/prisma/enums';
import { clientPhotoOf } from '../client/client-photo-of';
import { pausedOn } from '../health-pause/paused-on';
import { realPlanSaleWhere } from '../payments/real-plan-sale';
import { classesLeftOf } from './classes-left';
import type { LastContact } from './client-contact';
import type { ContactAlertReason } from './first-90-days-alerts';
import type { OpenContactAlert } from './list-contact-alerts';
import type { MarkContactedStore } from './mark-contacted';
import { withoutPausedDays } from './paused-days';

const reasonNames: Record<PrismaContactAlertReason, ContactAlertReason> = {
  NO_BOOKING_7_DAYS: 'no_booking_7_days',
  FEWER_THAN_2_CLASSES_BY_DAY_15: 'fewer_than_2_classes_by_day_15',
  FEWER_THAN_4_CLASSES_IN_FIRST_30_DAYS:
    'fewer_than_4_classes_in_first_30_days',
  PLAN_ENDS_WITHIN_5_DAYS: 'plan_ends_within_5_days',
  PLAN_EXPIRED_NOT_RENEWED: 'plan_expired_not_renewed',
};

export const createPrismaContactAlerts = (
  prisma: PrismaClient,
  now: () => Date = () => new Date(),
): {
  /** Every open alert, or one Client's (staff pick E4 A). */
  findOpen: (clientId?: string) => Promise<OpenContactAlert[]>;
  findLastContact: (clientId: string) => Promise<LastContact | null>;
  mark: MarkContactedStore['mark'];
} => ({
  findLastContact: (clientId) =>
    prisma.contactAlert
      .findFirst({
        where: { clientId, contactedAt: { not: null }, deletedAt: null },
        orderBy: [{ contactedAt: 'desc' }, { id: 'asc' }],
        select: { contactedAt: true, contactedByAccountId: true },
      })
      .then((row) =>
        row?.contactedAt == null
          ? null
          : {
              contactedAt: row.contactedAt,
              contactedByAccountId: row.contactedByAccountId,
            },
      ),

  findOpen: (clientId) =>
    prisma.contactAlert
      .findMany({
        where: {
          ...(clientId === undefined ? {} : { clientId }),
          contactedAt: null,
          deletedAt: null,
          client: {
            deletedAt: null,
            // Nobody calls her while she is paused (booking ADR-0017).
            healthPauses: { none: pausedOn(boliviaDate(now())) },
            freezes: {
              none: {
                ...pausedOn(boliviaDate(now())),
                state: FreezeState.APPROVED,
              },
            },
          },
          // Who sent the receipt of her next Plan is not asked to renew; a
          // rejected one lists her again.
          NOT: {
            reason: {
              in: [
                PrismaContactAlertReason.PLAN_ENDS_WITHIN_5_DAYS,
                PrismaContactAlertReason.PLAN_EXPIRED_NOT_RENEWED,
              ],
            },
            client: {
              payments: {
                some: { ...realPlanSaleWhere, state: PaymentState.PENDING },
              },
            },
          },
        },
        orderBy: [{ openedAt: 'asc' }, { id: 'asc' }],
        select: {
          clientId: true,
          reason: true,
          openedAt: true,
          client: {
            select: {
              name: true,
              phone: true,
              promotionsRefusedAt: true,
              profileImageAssetId: true,
              subscriptions: {
                where: {
                  ...coveredPlan(prisma),
                  plan: { priceCentavos: { gt: 0 } },
                },
                orderBy: [{ startsOn: 'asc' }, { id: 'asc' }],
                take: 1,
                select: { startsOn: true },
              },
              healthPauses: {
                where: { deletedAt: null },
                select: { startsOn: true, endsOn: true },
              },
              freezes: {
                where: { deletedAt: null, state: FreezeState.APPROVED },
                select: { startsOn: true, endsOn: true },
              },
              bookings: {
                where: { state: BookingState.BOOKED },
                select: { createdAt: true },
              },
            },
          },
        },
      })
      .then(async (rows) => {
        const clientIds = [...new Set(rows.map((row) => row.clientId))];
        const [ends, classesLeft, covered] = await Promise.all([
          prisma.subscription.groupBy({
            by: ['clientId'],
            where: { ...realPlanWhere, clientId: { in: clientIds } },
            _max: { endsOn: true },
          }),
          classesLeftOf(prisma, clientIds, boliviaDate(now())),
          readCoveredSince(prisma, clientIds, boliviaDate(now())),
        ]);
        const planEndsOn = new Map(
          ends.map((row) => [row.clientId, row._max.endsOn]),
        );
        return rows.flatMap((row) => {
          const startedOn = row.client.subscriptions[0]?.startsOn;
          if (startedOn === undefined) return [];
          return [
            {
              clientId: row.clientId,
              name: row.client.name,
              photo: clientPhotoOf(row.client.profileImageAssetId),
              phone: row.client.phone,
              startedOn,
              countsFrom: withoutPausedDays(startedOn, boliviaDate(now()), [
                ...row.client.healthPauses,
                ...row.client.freezes,
              ]),
              coveredSince: covered.get(row.clientId) ?? null,
              planEndsOn: planEndsOn.get(row.clientId) ?? null,
              classesLeft: classesLeft.get(row.clientId) ?? 0,
              promotionsRefused: row.client.promotionsRefusedAt !== null,
              reason: reasonNames[row.reason],
              openedAt: row.openedAt,
              bookedAt: row.client.bookings.map((booking) => booking.createdAt),
            },
          ];
        });
      }),

  mark: async (input) => {
    const reasons = await prisma.$transaction(async (transaction) => {
      const open = await transaction.contactAlert.findMany({
        where: {
          clientId: input.clientId,
          contactedAt: null,
          deletedAt: null,
        },
        select: { reason: true },
      });
      if (open.length === 0) return [];
      await transaction.contactAlert.updateMany({
        where: {
          clientId: input.clientId,
          contactedAt: null,
          deletedAt: null,
        },
        data: {
          contactedAt: input.occurredAt,
          contactedByAccountId: input.accountId,
        },
      });
      await transaction.auditRecord.create({
        data: {
          actionCode: 'contact_alert.contacted',
          outcome: AuditOutcome.SUCCEEDED,
          actorKind: AuditActorKind.ACCOUNT,
          actorAccountId: input.audit.accountId,
          actorRole: input.audit.role,
          impersonationId: input.audit.impersonationId,
          targetType: 'client',
          targetId: input.clientId,
          correlationId: randomUUID(),
          occurredAt: input.occurredAt,
          metadata: {
            reasons: open.map((row) => reasonNames[row.reason]),
          },
        },
      });
      return open.map((row) => reasonNames[row.reason]);
    });
    return reasons;
  },
});
