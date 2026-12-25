import { randomUUID } from 'node:crypto';
import { readReferralPage } from '../../src/booking/administration/referral-page';
import { readReferralsOfHost } from '../../src/booking/payments/listed-referrals';
import { createPrismaCashCloseExplanations } from '../../src/back-office/cash-close/prisma-cash-close-explanations';
import { createAttendanceReminderJob } from '../../src/booking/sessions/attendance-reminder-job';
import { acrossStoreReviewWall } from '../../src/database/store-review-scope';
import type { AuthenticatedPrincipal } from '../../src/system-identity/authentication/resolve-authenticated-principal';
import { createPrismaFeedbackStore } from '../../src/system-identity/feedback/prisma-feedback-store';
import { bookingClock } from './booking-command-test-support';
import {
  startStoreReviewWorld,
  type StoreReviewWorld,
  type StudioSide,
} from './store-review-test-support';

const hour = 60 * 60 * 1_000;

// AFT-039, from the branch review: the reviewers' feedback and the review
// classes' attendance reminders, which the first pass of the wall missed.
describe('the store-review wall, second pass (AFT-039)', () => {
  let world: StoreReviewWorld;

  beforeAll(async () => {
    world = await startStoreReviewWorld();
  });

  afterAll(async () => {
    await world?.stop();
  });

  it("keeps a reviewer's feedback out of the Administrators' inbox", async () => {
    const feedback = (accountId: string, text: string) =>
      world.raw.feedback.create({
        data: {
          id: randomUUID(),
          accountId,
          app: 'CLIENT',
          senderRole: 'client',
          type: 'PROBLEM',
          text,
          appVersion: '1.5.0',
          appBuild: '1',
          platform: 'IOS',
          osVersion: '18.2',
          createdAt: bookingClock,
        },
      });
    await feedback(world.real.accountId, 'Real studio feedback');
    await feedback(world.review.accountId, 'Reviewer feedback text');
    const store = createPrismaFeedbackStore(world.prisma, {
      recordNotification: () => Promise.resolve(),
    });

    const page = await world.as('real', () =>
      store.list({ page: 1, pageSize: 50 }),
    );
    const all = await world.as('real', () => store.listAll());

    expect(page.items.map((row) => row.text)).toEqual(['Real studio feedback']);
    expect(page.totalItems).toBe(1);
    expect(page.newCount).toBe(1);
    expect(all.map((row) => row.text)).toEqual(['Real studio feedback']);
  });

  // R22: the list of who invited whom is read with SQL of its own.
  it('lists the referrals of its own side only', async () => {
    const pairOn = async (storeReview: boolean) => {
      const host = storeReview ? world.review : world.real;
      const invite = async (name: string, withReferral: boolean) => {
        const friend = await world.raw.client.create({
          data: {
            name,
            referralCode: randomUUID(),
            account: {
              create: { email: `${randomUUID()}@example.com`, storeReview },
            },
          },
        });
        await world.raw.clientAcquisition.create({
          data: {
            clientId: friend.id,
            declaredChannel: 'FRIEND',
            channel: 'FRIEND',
            referralCode: 'AMIGA',
            referrerClientId: host.clientId,
          },
        });
        if (!withReferral) return;
        await world.raw.referral.create({
          data: {
            referrerClientId: host.clientId,
            referredClientId: friend.id,
          },
        });
      };
      const side = storeReview ? 'Revisión' : 'Estudio';
      await invite(`${side} por la app`, true);
      await invite(`${side} por recepción`, false);
    };
    await pairOn(false);
    await pairOn(true);

    const page = await world.as('real', () =>
      readReferralPage(world.prisma, { page: 1, pageSize: 50 }),
    );
    expect(page.rows.map(({ referredName }) => referredName).sort()).toEqual([
      'Estudio por la app',
      'Estudio por recepción',
    ]);
    expect(page).toMatchObject({ totalItems: 2, pendingCount: 2 });
    for (const scope of ['real', 'review'] as const) {
      await expect(
        world.as(scope, () =>
          readReferralsOfHost(world.prisma, world.review.clientId),
        ),
      ).resolves.toHaveLength(scope === 'real' ? 0 : 2);
    }
  });

  it('reminds the review Trainer of attendance and never fails the real sweep', async () => {
    // Both classes ended 40 minutes ago, each with its Client booked; the
    // real Trainer signs in too.
    await world.raw.account.create({
      data: {
        email: `${randomUUID()}@example.com`,
        staffMemberId: world.real.trainerId,
      },
    });
    for (const side of [world.real, world.review]) {
      await world.raw.session.update({
        where: { id: side.sessionId },
        data: {
          startsAt: new Date(bookingClock.getTime() - 2 * hour),
          endsAt: new Date(bookingClock.getTime() - hour + 20 * 60 * 1_000),
        },
      });
      await world.raw.booking.create({
        data: {
          sessionId: side.sessionId,
          clientId: side.clientId,
          subscriptionId: side.subscriptionId,
          state: 'BOOKED',
          createdByAccountId: side.accountId,
        },
      });
    }
    const recipients: string[] = [];
    const job = createAttendanceReminderJob(
      world.prisma,
      () => bookingClock,
      (_transaction, notification) => {
        recipients.push(notification.accountId);
        return Promise.resolve();
      },
    );

    // The worker's own scope sees only the real class, and fails on none.
    await expect(world.as('real', () => job.execute())).resolves.toEqual({
      sent: 1,
    });
    // Across the wall, the review class gets its reminder too.
    await expect(acrossStoreReviewWall(job).execute()).resolves.toEqual({
      sent: 1,
    });
    const sent = await world.raw.session.findMany({
      where: { id: { in: [world.real.sessionId, world.review.sessionId] } },
      select: { attendanceReminderSentAt: true },
    });
    expect(sent.every((row) => row.attendanceReminderSentAt !== null)).toBe(
      true,
    );
    expect(recipients).toHaveLength(2);
  });

  it('keeps a Cash Close and its explanation on its own side (17B)', async () => {
    const closeAt = async ({ branchId, accountId }: StudioSide) => {
      const close = await world.raw.cashClose.create({
        data: {
          branchId,
          businessDate: new Date('2026-09-01T00:00:00.000Z'),
          expectedCentavos: 1_000,
          cashPaymentCount: 1,
          countedCentavos: 500,
          closedByAccountId: accountId,
          closedAt: bookingClock,
        },
      });
      const explanation = await world.raw.cashCloseExplanation.create({
        data: {
          cashCloseId: close.id,
          revision: 1,
          reason: 'unknown',
          explainedByAccountId: accountId,
          explainedAt: bookingClock,
        },
      });
      const principal: AuthenticatedPrincipal = {
        accountId,
        authenticationSessionId: randomUUID(),
        identity: {
          kind: 'staff',
          staffMemberId: randomUUID(),
          role: 'administrator',
          branchIds: [],
        },
      };
      return { close, explanation, principal };
    };
    const real = await closeAt(world.real);
    const review = await closeAt(world.review);
    const explain = (own: typeof real, other: typeof real) =>
      createPrismaCashCloseExplanations(world.prisma, {
        now: () => bookingClock,
      }).explainCashClose(
        {
          cashCloseId: other.close.id,
          reason: 'wrong_change',
          detail: null,
          replacesId: other.explanation.id,
        },
        own.principal,
        randomUUID(),
      );
    for (const [scope, own, other] of [
      ['real', real, review],
      ['review', review, real],
    ] as const) {
      await expect(
        world.as(scope, () =>
          world.prisma.cashCloseExplanation.findMany({ select: { id: true } }),
        ),
      ).resolves.toEqual([{ id: own.explanation.id }]);
      await expect(
        world.as(scope, () => explain(own, other)),
      ).rejects.toMatchObject({ code: 'cash_close_not_found' });
    }
    await expect(
      world.as('real', () => explain(real, real)),
    ).resolves.toMatchObject({ reason: 'wrong_change' });
  });
});
