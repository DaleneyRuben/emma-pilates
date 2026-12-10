import type { Provider } from '@nestjs/common';
import type { PrismaClient } from '../../generated/prisma/client';
import { NOTIFICATION_RECORDER } from '../../notifications/notification-recorder.provider';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { syncAttendanceReview } from '../attendance-reviews/sync-attendance-review';
import {
  BookingArrivalsController,
  bookingArrivals,
} from './booking-arrivals.controller';
import { createPrismaBookingArrivals } from './prisma-booking-arrivals';

// Staff usability 3.1, wired here so booking.module.ts gains two lines.
export const bookingArrivalsWiring = {
  controllers: [BookingArrivalsController],
  providers: (prismaToken: symbol): Provider[] => [
    {
      provide: bookingArrivals,
      inject: [prismaToken, NOTIFICATION_RECORDER],
      useFactory: (
        prisma: PrismaClient,
        recordNotification: NotificationRecorder,
      ) =>
        createPrismaBookingArrivals(
          prisma,
          () => new Date(),
          (transaction, sessionId, now) =>
            syncAttendanceReview(
              transaction,
              sessionId,
              now,
              recordNotification,
            ),
        ),
    },
  ],
};
