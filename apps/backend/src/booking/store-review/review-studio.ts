import type { PrismaClient } from '../../generated/prisma/client';
import { runInStoreReviewScope } from '../../database/store-review-scope';

// AFT-039: the hidden «Sede Revisión» Apple's and Google's reviewers work
// in (owner, 2026-12-15/16, option A: the admin web never shows it).
export const reviewBranch = {
  name: 'Sede Revisión',
  address: 'Sede de prueba para la revisión de las tiendas',
};

// The review Trainer teaches three classes a day, Monday to Saturday; the
// review Nutritionist sees people every morning of those days.
export const reviewWeekdays = [1, 2, 3, 4, 5, 6];
export const reviewClassStarts = ['09:00', '18:00', '19:00'];
export const reviewClassMinutes = 60;
export const reviewClassCapacity = 8;
export const reviewEvaluationHours = {
  startsAtLocal: '10:00',
  endsAtLocal: '12:00',
};

// Each class keeps this many places free for the reviewer.
export const reviewFreePlaces = 3;

// Fictitious Clients on a reserved, never-deliverable domain (RFC 2606), so
// no email, push or promotion can reach anyone.
export const fictitiousClients = [
  'Ana Prueba',
  'Lucía Demo',
  'Carla Ejemplo',
  'Sofía Muestra',
  'Valeria Ensayo',
  'Martina Prueba',
  'Camila Demo',
  'Daniela Ejemplo',
].map((name) => ({
  name,
  email: `${name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(' ', '.')}@revision.invalid`,
}));

export const findReviewBranch = (
  prisma: PrismaClient,
): Promise<{ id: string; archivedAt: Date | null } | null> =>
  runInStoreReviewScope('all', () =>
    prisma.branch.findFirst({
      where: { storeReview: true },
      select: { id: true, archivedAt: true },
    }),
  );

// The store-review Clients the upkeep keeps in classes: the reviewer's and
// the fictitious ones, each with her Account.
export const reviewClientAccounts = (
  prisma: PrismaClient,
): Promise<{ id: string; clientId: string; email: string }[]> =>
  runInStoreReviewScope('all', () =>
    prisma.account
      .findMany({
        where: {
          storeReview: true,
          deletedAt: null,
          clientId: { not: null },
          client: { is: { deletedAt: null } },
        },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        select: { id: true, clientId: true, email: true },
      })
      .then((rows) => rows.map((row) => ({ ...row, clientId: row.clientId! }))),
  );
