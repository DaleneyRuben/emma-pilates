import type { Provider } from '@nestjs/common';
import type { PrismaClient } from '../../generated/prisma/client';
import { NOTIFICATION_RECORDER } from '../../notifications/notification-recorder.provider';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { evaluationCommands } from '../evaluations/evaluations.controller';
import type { EvaluationCommands } from '../evaluations/prisma-evaluation-commands';
import {
  StudioClosuresController,
  studioClosures,
} from './studio-closure.controller';
import { createStudioClosures } from './studio-closures';

// Wired here so booking.module.ts gains two lines.
export const studioClosureWiring = {
  controllers: [StudioClosuresController],
  providers: (prismaToken: symbol): Provider[] => [
    {
      provide: studioClosures,
      inject: [prismaToken, NOTIFICATION_RECORDER, evaluationCommands],
      useFactory: (
        prisma: PrismaClient,
        recordNotification: NotificationRecorder,
        evaluations: EvaluationCommands,
      ) =>
        createStudioClosures(prisma, {
          now: () => new Date(),
          recordNotification,
          cancelEvaluation: evaluations.cancelAsStaffWithin,
        }),
    },
  ],
};
