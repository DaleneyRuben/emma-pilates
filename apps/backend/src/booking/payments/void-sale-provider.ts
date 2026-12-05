import type { Provider } from '@nestjs/common';
import type { PrismaClient } from '../../generated/prisma/client';
import { NOTIFICATION_RECORDER } from '../../notifications/notification-recorder.provider';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { createPrismaVoidPayment } from './prisma-void-payment';
import { voidSale } from './void-sale';
import { voidSaleCommand, type VoidSaleCommand } from './void-sale.controller';

// The pushing recorder: «Anulamos tu compra» (booking ADR-0015) and a
// waitlist promotion the void frees both reach the phone.
export const voidSaleProvider = (prismaToken: symbol): Provider => ({
  provide: voidSaleCommand,
  inject: [prismaToken, NOTIFICATION_RECORDER],
  useFactory: (
    prisma: PrismaClient,
    recordNotification: NotificationRecorder,
  ): VoidSaleCommand => {
    const voids = createPrismaVoidPayment(prisma, { recordNotification });
    return (command, principal) =>
      voidSale(command, {
        principal,
        now: new Date(),
        voidPayment: (input) => voids.voidPayment(input),
      });
  },
});
