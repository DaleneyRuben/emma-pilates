import type { Provider } from '@nestjs/common';
import type { PrismaClient } from '../../generated/prisma/client';
import {
  AttendanceReviewsController,
  attendanceReviews,
} from './attendance-reviews.controller';
import { createPrismaAttendanceReviews } from './prisma-attendance-reviews';

// Staff usability scenario 6, wired here so booking.module.ts gains two lines.
export const attendanceReviewsWiring = {
  controllers: [AttendanceReviewsController],
  providers: (prismaToken: symbol): Provider[] => [
    {
      provide: attendanceReviews,
      inject: [prismaToken],
      useFactory: (prisma: PrismaClient) =>
        createPrismaAttendanceReviews(prisma),
    },
  ],
};
