import type { Provider } from '@nestjs/common';
import type { PrismaClient } from '../../generated/prisma/client';
import { NOTIFICATION_RECORDER } from '../../notifications/notification-recorder.provider';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import {
  HealthPausesController,
  healthPauses,
} from './health-pause.controller';
import { createHealthPauses } from './health-pauses';

// Wired here so booking.module.ts gains two lines.
export const healthPauseWiring = {
  controllers: [HealthPausesController],
  providers: (prismaToken: symbol): Provider[] => [
    {
      provide: healthPauses,
      inject: [prismaToken, NOTIFICATION_RECORDER],
      useFactory: (
        prisma: PrismaClient,
        recordNotification: NotificationRecorder,
      ) =>
        createHealthPauses(prisma, {
          now: () => new Date(),
          recordNotification,
        }),
    },
  ],
};
