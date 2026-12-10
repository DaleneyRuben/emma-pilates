import type { Provider } from '@nestjs/common';
import type { PrismaClient } from '../../../generated/prisma/client';
import { NOTIFICATION_RECORDER } from '../../../notifications/notification-recorder.provider';
import type { NotificationRecorder } from '../../../notifications/prisma-notification-store';
import { createPrismaSaleMistakes } from './prisma-sale-mistakes';
import {
  SaleMistakesController,
  saleMistakes,
} from './sale-mistakes.controller';

// Staff usability 3.7, wired here so booking.module.ts gains two lines.
export const saleMistakesWiring = {
  controllers: [SaleMistakesController],
  providers: (prismaToken: symbol): Provider[] => [
    {
      provide: saleMistakes,
      inject: [prismaToken, NOTIFICATION_RECORDER],
      useFactory: (
        prisma: PrismaClient,
        recordNotification: NotificationRecorder,
      ) => createPrismaSaleMistakes(prisma, { recordNotification }),
    },
  ],
};
