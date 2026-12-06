import type { Provider } from '@nestjs/common';
import type { PrismaClient } from '../../../generated/prisma/client';
import { NOTIFICATION_RECORDER } from '../../../notifications/notification-recorder.provider';
import type { NotificationRecorder } from '../../../notifications/prisma-notification-store';
import { observePayment } from './observe-payment';
import {
  AdministratorObservationController,
  observationOperations,
  type ObservationOperations,
} from './observation.controller';
import { createPrismaObservation } from './prisma-observation';
import { createPrismaRegularization } from './prisma-regularization';
import { ClientRegularizationController } from './regularization.controller';
import {
  decideRegularization,
  submitRegularization,
} from './regularize-payment';

// Booking ADR-0015's slice, wired here so booking.module.ts gains two lines
// (the invoice-file-wiring pattern). The recorder pushes each notice.
export const observationWiring = {
  controllers: [
    AdministratorObservationController,
    ClientRegularizationController,
  ],
  providers: (prismaToken: symbol): Provider[] => [
    {
      provide: observationOperations,
      inject: [prismaToken, NOTIFICATION_RECORDER],
      useFactory: (
        prisma: PrismaClient,
        recordNotification: NotificationRecorder,
      ): ObservationOperations => {
        const gateway = createPrismaObservation(prisma, { recordNotification });
        const regularizations = createPrismaRegularization(prisma, {
          recordNotification,
        });
        return {
          observe: (command, principal) =>
            observePayment(command, {
              principal,
              now: new Date(),
              observe: (input) => gateway.observe(input),
            }),
          submitRegularization: (command, principal) =>
            submitRegularization(command, principal, {
              gateway: regularizations,
              now: new Date(),
            }),
          decideRegularization: (command, principal) =>
            decideRegularization(command, principal, {
              gateway: regularizations,
              now: new Date(),
            }),
        };
      },
    },
  ],
};
