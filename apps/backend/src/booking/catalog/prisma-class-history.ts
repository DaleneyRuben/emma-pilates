import type { Prisma } from '../../generated/prisma/client';
import type { ClassHistoryEntry } from '../class-history';
import { staffPhotoOf } from '../staff/photo/staff-photo-of';

/**
 * A Client's past classes, newest first: the Bookings that stand and whose
 * attendance says she came, and with `includeAbsences` also those that say she
 * did not (item 11). A class with no attendance taken is left out.
 */
export const findClassHistory =
  (prisma: Prisma.TransactionClient) =>
  async (
    clientId: string,
    { includeAbsences }: { includeAbsences: boolean },
  ): Promise<ClassHistoryEntry[]> => {
    const bookings = await prisma.booking.findMany({
      where: {
        clientId,
        state: 'BOOKED',
        attendanceRecord: {
          outcome: includeAbsences
            ? { in: ['ATTENDED', 'NO_SHOW'] }
            : 'ATTENDED',
        },
      },
      orderBy: [{ session: { startsAt: 'desc' } }, { id: 'desc' }],
      select: {
        id: true,
        attendanceRecord: { select: { outcome: true } },
        session: {
          select: {
            id: true,
            startsAt: true,
            endsAt: true,
            classType: { select: { name: true } },
            trainer: { select: { name: true, profileImageAssetId: true } },
            branch: { select: { name: true } },
          },
        },
      },
    });
    return bookings.map((booking) => ({
      bookingId: booking.id,
      sessionId: booking.session.id,
      classTypeName: booking.session.classType.name,
      trainerName: booking.session.trainer.name,
      trainerPhoto: staffPhotoOf(booking.session.trainer.profileImageAssetId),
      branchName: booking.session.branch.name,
      startsAt: booking.session.startsAt,
      endsAt: booking.session.endsAt,
      outcome:
        booking.attendanceRecord?.outcome === 'NO_SHOW' ? 'absent' : 'attended',
    }));
  };
