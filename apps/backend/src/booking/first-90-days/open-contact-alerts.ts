import type { PrismaClient } from '../../generated/prisma/client';
import { ContactAlertReason as PrismaContactAlertReason } from '../../generated/prisma/enums';
import type { ContactAlertReason } from './first-90-days-alerts';

const reasonValues: Record<ContactAlertReason, PrismaContactAlertReason> = {
  no_booking_7_days: PrismaContactAlertReason.NO_BOOKING_7_DAYS,
  fewer_than_2_classes_by_day_15:
    PrismaContactAlertReason.FEWER_THAN_2_CLASSES_BY_DAY_15,
  fewer_than_4_classes_in_first_30_days:
    PrismaContactAlertReason.FEWER_THAN_4_CLASSES_IN_FIRST_30_DAYS,
  plan_ends_within_5_days: PrismaContactAlertReason.PLAN_ENDS_WITHIN_5_DAYS,
  plan_expired_not_renewed: PrismaContactAlertReason.PLAN_EXPIRED_NOT_RENEWED,
};

export const openContactAlerts = (
  prisma: PrismaClient,
  alerts: { clientId: string; reason: ContactAlertReason }[],
  openedAt: Date,
): Promise<number> =>
  prisma.$transaction(async (transaction) => {
    // The one a booking answered gives way: only one of each stays open.
    await transaction.contactAlert.updateMany({
      where: {
        OR: alerts.map((alert) => ({
          clientId: alert.clientId,
          reason: reasonValues[alert.reason],
        })),
        openedAt: { lt: openedAt },
        contactedAt: null,
        deletedAt: null,
      },
      data: { deletedAt: openedAt },
    });
    const { count } = await transaction.contactAlert.createMany({
      data: alerts.map((alert) => ({
        clientId: alert.clientId,
        reason: reasonValues[alert.reason],
        openedAt,
      })),
      skipDuplicates: true,
    });
    return count;
  });
