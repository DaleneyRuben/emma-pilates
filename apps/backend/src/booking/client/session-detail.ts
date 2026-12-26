import type { PrismaClient } from '../../generated/prisma/client';
import { BookingState } from '../../generated/prisma/enums';
import type { CatalogRepository } from '../catalog/catalog-repository';
import { readBookingOpening } from '../studio-settings/booking-opening';

/**
 * A class, for the team or for a Client. Before booking opens (booking
 * ADR-0022) a Client finds only the ones she is already in.
 */
export const createSessionDetail =
  (
    prisma: PrismaClient,
    catalog: Pick<CatalogRepository, 'findSessionDetail'>,
    now: () => Date,
  ) =>
  async (sessionId: string, clientId: string | null) => {
    if (clientId !== null && !(await readBookingOpening(prisma, now())).open) {
      const [booked, waiting] = await Promise.all([
        prisma.booking.count({
          where: { sessionId, clientId, state: BookingState.BOOKED },
        }),
        prisma.waitlistEntry.count({
          where: { sessionId, clientId, closedAt: null },
        }),
      ]);
      if (booked + waiting === 0) return null;
    }
    return catalog.findSessionDetail(sessionId);
  };
