import { randomUUID } from 'node:crypto';
import type { PrismaClient } from '../../src/generated/prisma/client';

const civil = (date: string) => new Date(`${date}T00:00:00.000Z`);

/** A Client whose Plan covers these days, without a sale behind it. */
export const clientWithPlan = async (
  prisma: PrismaClient,
  term: { startsOn: string; endsOn: string },
  name = 'Luz Pérez',
): Promise<string> => {
  const { id } = await prisma.client.create({
    data: {
      name,
      referralCode: `LUZ${randomUUID().slice(0, 8).toUpperCase()}`,
      subscriptions: {
        create: {
          plan: {
            create: {
              name: `Paquete ${randomUUID().slice(0, 8)}`,
              durationDays: 30,
              classAllowance: 8,
              priceCentavos: 59_000,
              displayOrder: 90,
            },
          },
          planNameSnapshot: 'Paquete de 8 clases',
          durationDaysSnapshot: 30,
          originalClassAllowance: 8,
          remainingClassAllowance: 8,
          activatedAt: civil(term.startsOn),
          startsOn: civil(term.startsOn),
          endsOn: civil(term.endsOn),
        },
      },
    },
  });
  return id;
};
