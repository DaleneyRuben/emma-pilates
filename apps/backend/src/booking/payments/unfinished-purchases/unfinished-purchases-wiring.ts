import type { Provider } from '@nestjs/common';
import type { PrismaClient } from '../../../generated/prisma/client';
import { createPrismaUnfinishedPurchases } from './prisma-unfinished-purchases';
import {
  ClientOpenPurchaseController,
  DeskOpenPurchaseController,
  UnfinishedPurchasesController,
  unfinishedPurchases,
} from './unfinished-purchases.controller';

// Wired here so booking.module.ts gains two lines.
export const unfinishedPurchasesWiring = {
  controllers: [
    UnfinishedPurchasesController,
    DeskOpenPurchaseController,
    ClientOpenPurchaseController,
  ],
  providers: (prismaToken: symbol): Provider[] => [
    {
      provide: unfinishedPurchases,
      inject: [prismaToken],
      useFactory: (prisma: PrismaClient) =>
        createPrismaUnfinishedPurchases(prisma),
    },
  ],
};
