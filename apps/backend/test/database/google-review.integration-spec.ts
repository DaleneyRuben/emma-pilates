import { PrismaPg } from '@prisma/adapter-pg';
import { createFirst90DaysJob } from '../../src/booking/first-90-days/prisma-first-90-days';
import { PrismaClient } from '../../src/generated/prisma/client';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import {
  DatabaseTestContext,
  startDatabaseTestContext,
} from './database-test-context';
import {
  createBookedSession,
  createClientWithPlan,
} from './first-90-days-test-support';

const startsOn = new Date('2026-09-08T00:00:00.000Z');
// Noon of day 30 in La Paz.
const day30 = new Date('2026-10-08T16:00:00.000Z');
const reviewUrl = 'https://g.page/r/CdEfGh123/review';

const review = {
  type: 'google_review',
  title: 'Tu primer mes',
  message: 'Si quieres, cuenta en Google cómo te fue.',
  destinationType: 'branch',
};
const today = {
  type: 'lifecycle_day_30',
  title: 'Tu primer mes',
  destinationType: null,
  destinationId: null,
};

// Idea 16 (owner, 2026-12-23): the notice of the first month asks for a
// review of the Branch where she had most classes.
describe('the google review in the notice of the first month (PostgreSQL)', () => {
  let context: DatabaseTestContext;
  let prisma: PrismaClient;
  let client: Awaited<ReturnType<typeof createClientWithPlan>>;

  beforeAll(async () => {
    context = await startDatabaseTestContext();
    prisma = new PrismaClient({ adapter: new PrismaPg(context.pool) });
  });
  beforeEach(async () => {
    client = await createClientWithPlan(prisma, { name: 'Valeria', startsOn });
  });
  afterAll(async () => {
    await prisma?.$disconnect();
    await context?.stop();
  });

  /** A class of hers on that day, in a Branch of its own unless told. */
  const visit = async (
    date: string,
    branchId?: string,
    outcome: 'ATTENDED' | 'NO_SHOW' | null = 'ATTENDED',
  ) => {
    const booking = await createBookedSession(prisma, {
      ...client,
      createdAt: startsOn,
      startsAt: new Date(`${date}T14:00:00.000Z`),
    });
    const session = await prisma.session.findUniqueOrThrow({
      where: { id: booking.sessionId },
    });
    if (branchId !== undefined)
      await prisma.session.update({
        where: { id: session.id },
        data: { branchId },
      });
    if (outcome !== null)
      await prisma.attendanceRecord.create({
        data: {
          bookingId: booking.id,
          outcome,
          recordedByAccountId: client.accountId,
          recordedAt: session.endsAt,
        },
      });
    return { ...booking, branchId: branchId ?? session.branchId };
  };

  const link = (branchId: string, url: string | null = reviewUrl) =>
    prisma.branch.update({
      where: { id: branchId },
      data: { reviewUrl: url },
    });

  const run = () =>
    createFirst90DaysJob(prisma, () => day30, recordNotification).execute();

  const inbox = () =>
    prisma.notification.findMany({
      where: { accountId: client.accountId },
      select: {
        type: true,
        title: true,
        message: true,
        destinationType: true,
        destinationId: true,
      },
    });

  it('names the branch where she had most classes, once', async () => {
    const often = await visit('2026-09-10');
    await visit('2026-09-12', often.branchId);
    const once = await visit('2026-09-20');
    await link(often.branchId);
    await link(once.branchId);
    await run();
    await run();
    await expect(inbox()).resolves.toEqual([
      { ...review, destinationId: often.branchId },
    ]);
  });

  it('counts only the classes marked as attended', async () => {
    const taken = await visit('2026-09-10');
    const other = await visit('2026-09-12', undefined, 'NO_SHOW');
    await visit('2026-09-16', other.branchId, null);
    await visit('2026-10-20', other.branchId, null);
    await link(taken.branchId);
    await link(other.branchId);
    await run();
    await expect(inbox()).resolves.toEqual([
      { ...review, destinationId: taken.branchId },
    ]);
  });

  it("keeps today's message without a link", async () => {
    await visit('2026-09-10');
    await run();
    await expect(inbox()).resolves.toEqual([expect.objectContaining(today)]);
  });

  it("keeps today's message for whoever has not come yet", async () => {
    const ahead = await visit('2026-10-20', undefined, null);
    await link(ahead.branchId);
    await run();
    await expect(inbox()).resolves.toEqual([expect.objectContaining(today)]);
  });

  it('takes only an https link of up to 500 characters', async () => {
    const { branchId } = await visit('2026-09-10');
    for (const url of [
      'http://g.page/r/1',
      `https://g.page/${'x'.repeat(500)}`,
    ])
      await expect(link(branchId, url)).rejects.toThrow(
        'branches_review_url_check',
      );
  });
});
