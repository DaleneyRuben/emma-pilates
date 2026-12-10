import type { Provider } from '@nestjs/common';
import type { PrismaClient } from '../../generated/prisma/client';
import {
  BookingArrivalsController,
  bookingArrivals,
} from './booking-arrivals.controller';
import { createPrismaBookingArrivals } from './prisma-booking-arrivals';

// Staff usability 3.1, wired here so booking.module.ts gains two lines.
export const bookingArrivalsWiring = {
  controllers: [BookingArrivalsController],
  providers: (prismaToken: symbol): Provider[] => [
    {
      provide: bookingArrivals,
      inject: [prismaToken],
      useFactory: (prisma: PrismaClient) => createPrismaBookingArrivals(prisma),
    },
  ],
};
