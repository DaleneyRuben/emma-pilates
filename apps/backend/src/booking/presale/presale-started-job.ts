import type { PrismaClient } from '../../generated/prisma/client';
import { realClientSql } from '../../database/store-review-sql';
import { sweepEach } from '../../jobs/sweep-each';
import {
  plansOnSale,
  readBookingOpening,
} from '../studio-settings/booking-opening';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';

type Waiting = { interestId: string; clientId: string; accountId: string };

// Follow-up 338b: the preventa has started once any Plan is visible and there
// is an Opening Date (owner, 2026-12-26), since nothing is sold before. A
// hidden Plan may cost Bs 0 (Courtesy Access); a visible one never does.
const visiblePlan = `EXISTS (
  SELECT 1 FROM booking.plans AS plan
  WHERE plan.hidden_at IS NULL AND plan.price_centavos > 0)`;

// A live request not told yet, from a live Client with a working Account
// outside the store-review wall (owner, 2026-12-17: a closed Account's
// request is removed and never told).
const stillWaiting = `
  interest.notified_at IS NULL
  AND interest.deleted_at IS NULL
  AND client.deleted_at IS NULL
  AND account.deleted_at IS NULL
  AND account.disabled_at IS NULL
  AND ${realClientSql('client.id')}`;

export const presaleStartedNotice = {
  type: 'presale_started',
  title: '¡Empezó la preventa de Emma Pilates Studio!',
  message: 'Ya puedes elegir tu plan en la app.',
} as const;

// Follow-up 338b (owner approved 2026-12-17): swept every minute, so a new
// Plan, «Mostrar» on a hidden one and a first Opening Date start it without
// touching their commands, and a request made afterwards is told on the next sweep.
// notified_at is set with the notice, so each Client hears it once.
export const createPresaleStartedJob = (
  prisma: PrismaClient,
  now: () => Date,
  recordNotification: NotificationRecorder,
) => ({
  execute: async (): Promise<{ sent: number }> => {
    const instant = now();
    if (!plansOnSale(await readBookingOpening(prisma, instant))) {
      return { sent: 0 };
    }
    const waiting = await prisma.$queryRawUnsafe<Waiting[]>(
      `SELECT interest.id AS "interestId",
              client.id AS "clientId",
              account.id AS "accountId"
       FROM booking.presale_interests AS interest
       JOIN booking.clients AS client ON client.id = interest.client_id
       JOIN system.accounts AS account ON account.client_id = client.id
       WHERE ${stillWaiting}
         AND ${visiblePlan}
       ORDER BY interest.requested_at, interest.id`,
    );
    let sent = 0;

    await sweepEach(
      'presale_started',
      waiting,
      (row) => row.interestId,
      async (row) => {
        const told = await prisma.$transaction(async (transaction) => {
          // Told by another sweep or removed since the read: nothing. A
          // request stamped after this instant (the API's clock a little
          // ahead) waits for the next sweep, as notified_at may not precede it.
          const claimed = await transaction.presaleInterest.updateMany({
            where: {
              id: row.interestId,
              notifiedAt: null,
              deletedAt: null,
              requestedAt: { lte: instant },
            },
            data: { notifiedAt: instant },
          });
          if (claimed.count === 0) return false;
          await recordNotification(transaction, {
            accountId: row.accountId,
            category: 'announcement',
            ...presaleStartedNotice,
            businessEventKey: `presale-started:${row.clientId}`,
            destination: { type: 'plans', id: null },
            occurredAt: instant,
          });
          return true;
        });
        if (told) sent += 1;
      },
    );

    return { sent };
  },
});
