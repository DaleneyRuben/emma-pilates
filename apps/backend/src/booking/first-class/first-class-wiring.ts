import type { Provider } from '@nestjs/common';
import type { PrismaClient } from '../../generated/prisma/client';
import { FirstClassController, firstClass } from './first-class.controller';
import { createPrismaContactLists } from './prisma-contact-lists';

// Wired here so booking.module.ts gains two lines.
export const firstClassWiring = {
  controllers: [FirstClassController],
  providers: (prismaToken: symbol): Provider[] => [
    {
      provide: firstClass,
      inject: [prismaToken],
      useFactory: (prisma: PrismaClient) =>
        createPrismaContactLists(prisma).firstClass,
    },
  ],
};
