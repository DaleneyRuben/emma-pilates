import type { Provider } from '@nestjs/common';
import type { PrismaClient } from '../../generated/prisma/client';
import { PlansEndingController, plansEnding } from './plans-ending.controller';
import { createPrismaPlansEnding } from './prisma-plans-ending';

// Wired here so booking.module.ts gains two lines.
export const plansEndingWiring = {
  controllers: [PlansEndingController],
  providers: (prismaToken: symbol): Provider[] => [
    {
      provide: plansEnding,
      inject: [prismaToken],
      useFactory: (prisma: PrismaClient) => createPrismaPlansEnding(prisma),
    },
  ],
};
