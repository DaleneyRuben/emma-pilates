import type { Provider } from '@nestjs/common';
import type { PrismaClient } from '../../../generated/prisma/client';
import {
  ClientHomeController,
  clientHomeOperations,
  type ClientHomeOperations,
} from './client-home.controller';
import {
  markWelcomeSeen,
  readClientHome,
  requestPresaleInterest,
} from './prisma-client-home';

// Follow-up 332's client home, wired here so booking.module.ts, already past
// the file-size limit, gains two lines (the client-photo pattern).
export const clientHomeWiring = {
  controllers: [ClientHomeController],
  providers: (prismaToken: symbol): Provider[] => [
    {
      provide: clientHomeOperations,
      inject: [prismaToken],
      useFactory: (prisma: PrismaClient): ClientHomeOperations => ({
        read: (clientId) => readClientHome(prisma, clientId, new Date()),
        markWelcomeSeen: (clientId) =>
          markWelcomeSeen(prisma, clientId, new Date()),
        requestPresaleInterest: (clientId) =>
          requestPresaleInterest(prisma, clientId, new Date()),
      }),
    },
  ],
};
