import type { Provider } from '@nestjs/common';
import type { PrismaClient } from '../../../generated/prisma/client';
import { NOTIFICATION_RECORDER } from '../../../notifications/notification-recorder.provider';
import type { NotificationRecorder } from '../../../notifications/prisma-notification-store';
import { evaluationCommands } from '../evaluations.controller';
import type { EvaluationCommands } from '../prisma-evaluation-commands';
import {
  DaysOffDecisionsController,
  NutritionistDaysOffController,
  daysOff,
} from './days-off.controller';
import { createPrismaDaysOff } from './prisma-days-off';

// Staff usability 2.1, wired here so booking.module.ts gains two lines.
export const daysOffWiring = {
  controllers: [NutritionistDaysOffController, DaysOffDecisionsController],
  providers: (prismaToken: symbol): Provider[] => [
    {
      provide: daysOff,
      inject: [prismaToken, NOTIFICATION_RECORDER, evaluationCommands],
      useFactory: (
        prisma: PrismaClient,
        recordNotification: NotificationRecorder,
        evaluations: EvaluationCommands,
      ) =>
        createPrismaDaysOff(prisma, {
          recordNotification,
          cancelEvaluation: (evaluationId, principal) =>
            evaluations.cancelEvaluationAsStaff(evaluationId, principal),
        }),
    },
  ],
};
