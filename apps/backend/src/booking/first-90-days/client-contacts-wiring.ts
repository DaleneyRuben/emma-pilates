import type { Provider } from '@nestjs/common';
import type { PrismaClient } from '../../generated/prisma/client';
import {
  ClientContactsController,
  clientContacts,
} from './client-contacts.controller';
import { createPrismaClientContacts } from './client-contacts';

// Staff usability 4.2, wired here so booking.module.ts gains two lines.
export const clientContactsWiring = {
  controllers: [ClientContactsController],
  providers: (prismaToken: symbol): Provider[] => [
    {
      provide: clientContacts,
      inject: [prismaToken],
      useFactory: (prisma: PrismaClient) => createPrismaClientContacts(prisma),
    },
  ],
};
