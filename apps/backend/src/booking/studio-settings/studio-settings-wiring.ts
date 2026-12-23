import type { Provider } from '@nestjs/common';
import type { PrismaClient } from '../../generated/prisma/client';
import { NOTIFICATION_RECORDER } from '../../notifications/notification-recorder.provider';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { createBookingAnnouncement } from './booking-announcement';
import {
  BookingAnnouncementController,
  bookingAnnouncementOperations,
} from './booking-announcement.controller';
import { createPrismaStudioSettings } from './prisma-studio-settings';
import {
  studioSettingsControllers,
  studioSettingsOperations,
} from './studio-settings.controller';

// BKM-004's slice, wired here so booking.module.ts, already past the
// file-size limit, gains two lines (the promotions-wiring pattern).
export const studioSettingsWiring = {
  controllers: [...studioSettingsControllers, BookingAnnouncementController],
  providers: (prismaToken: symbol): Provider[] => [
    {
      provide: studioSettingsOperations,
      inject: [prismaToken],
      useFactory: (prisma: PrismaClient) =>
        createPrismaStudioSettings(prisma, { now: () => new Date() }),
    },
    {
      provide: bookingAnnouncementOperations,
      inject: [prismaToken, NOTIFICATION_RECORDER],
      useFactory: (
        prisma: PrismaClient,
        recordNotification: NotificationRecorder,
      ) =>
        createBookingAnnouncement(prisma, {
          now: () => new Date(),
          recordNotification,
        }),
    },
  ],
};
