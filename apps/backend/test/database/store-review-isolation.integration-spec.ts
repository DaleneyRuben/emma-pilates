import { randomUUID } from 'node:crypto';
import { createCatalogRepository } from '../../src/booking/catalog/prisma-catalog-repository';
import { lookUpReferralCode } from '../../src/booking/acquisition/referral-code-lookup';
import { PrismaBookingCommands } from '../../src/booking/commands/prisma-booking-commands';
import {
  listSessionAvailability,
  listSessionsAcrossBranches,
} from '../../src/booking/session-availability';
import { bookingClock } from './booking-command-test-support';
import {
  startStoreReviewWorld,
  type StoreReviewWorld,
} from './store-review-test-support';

const week = { limit: 100 };
const from = new Date(bookingClock.getTime() - 24 * 60 * 60 * 1_000);
const until = new Date(bookingClock.getTime() + 7 * 24 * 60 * 60 * 1_000);

describe('the store-review wall (AFT-039)', () => {
  let world: StoreReviewWorld;

  beforeAll(async () => {
    world = await startStoreReviewWorld();
  });

  afterAll(async () => {
    await world?.stop();
  });

  const branchIds = async () =>
    (await createCatalogRepository(world.prisma).listBranches()).map(
      (branch) => branch.id,
    );

  it('hides the review Branch from the real studio and shows only it to a reviewer', async () => {
    const real = await world.as('real', branchIds);
    expect(real).toContain(world.real.branchId);
    expect(real).not.toContain(world.review.branchId);

    await expect(world.as('review', branchIds)).resolves.toEqual([
      world.review.branchId,
    ]);
  });

  it('keeps review Sessions out of a real schedule, even asked by Branch', async () => {
    const list = listSessionAvailability(world.prisma);
    const ids = (branchId: string) =>
      list({ branchId, from, until, ...week }).then((sessions) =>
        sessions.map((session) => session.id),
      );

    await expect(
      world.as('real', () => ids(world.review.branchId)),
    ).resolves.toEqual([]);
    await expect(
      world.as('real', () => ids(world.real.branchId)),
    ).resolves.toEqual([world.real.sessionId]);
    await expect(
      world.as('review', () => ids(world.real.branchId)),
    ).resolves.toEqual([]);
    await expect(
      world.as('review', () => ids(world.review.branchId)),
    ).resolves.toEqual([world.review.sessionId]);
  });

  it('keeps review Sessions out of the Administrator search across Branches', async () => {
    const sessions = await world.as('real', () =>
      listSessionsAcrossBranches(world.prisma)({ from, until, ...week }),
    );
    const ids = sessions.map((session) => session.id);

    expect(ids).toContain(world.real.sessionId);
    expect(ids).not.toContain(world.review.sessionId);
  });

  it('answers a review Session by id as a missing one', async () => {
    const detail = (id: string) =>
      createCatalogRepository(world.prisma).findSessionDetail(id);

    await expect(
      world.as('real', () => detail(world.review.sessionId)),
    ).resolves.toBeNull();
    await expect(
      world.as('review', () => detail(world.real.sessionId)),
    ).resolves.toBeNull();
    await expect(
      world.as('review', () => detail(world.review.sessionId)),
    ).resolves.not.toBeNull();
  });

  it('never lets a real Client book a review Session, nor a reviewer a real one', async () => {
    const commands = new PrismaBookingCommands(
      world.prisma,
      () => bookingClock,
    );
    const book = (sessionId: string, side: typeof world.real) =>
      commands.create({ sessionId }, world.clientPrincipal(side));

    const missing = await world
      .as('real', () => book(randomUUID(), world.real))
      .catch((error: Error) => error.message);
    await expect(
      world.as('real', () => book(world.review.sessionId, world.real)),
    ).rejects.toThrow(missing as string);
    await expect(
      world.as('review', () => book(world.real.sessionId, world.review)),
    ).rejects.toThrow(missing as string);
    expect(
      await world.raw.booking.count({
        where: {
          sessionId: { in: [world.real.sessionId, world.review.sessionId] },
        },
      }),
    ).toBe(0);

    await expect(
      world.as('review', () => book(world.review.sessionId, world.review)),
    ).resolves.toHaveProperty('id');
  });

  it("hides the store-review Accounts' Clients and Staff from the real studio", async () => {
    const clientIds = await world.as('real', () =>
      world.prisma.client.findMany({ select: { id: true } }),
    );
    const staffIds = await world.as('real', () =>
      world.prisma.staffMember.findMany({ select: { id: true } }),
    );

    expect(clientIds.map((c) => c.id)).toContain(world.real.clientId);
    expect(clientIds.map((c) => c.id)).not.toContain(world.review.clientId);
    expect(staffIds.map((s) => s.id)).not.toContain(world.review.trainerId);
    await expect(
      world.as('all', () =>
        world.prisma.client.count({ where: { id: world.review.clientId } }),
      ),
    ).resolves.toBe(1);
  });

  it("never lets a real Client join a review Session's waitlist", async () => {
    const commands = new PrismaBookingCommands(
      world.prisma,
      () => bookingClock,
    );

    await expect(
      world.as('real', () =>
        commands.joinWaitlist(
          { sessionId: world.review.sessionId },
          world.clientPrincipal(world.real),
        ),
      ),
    ).rejects.toThrow();
    expect(
      await world.raw.waitlistEntry.count({
        where: { sessionId: world.review.sessionId },
      }),
    ).toBe(0);
  });

  it("answers the reviewer's referral code as unknown to the real studio", async () => {
    const reviewCode = 'REVISION-1';
    const realCode = 'LUCIA-1';
    for (const [clientId, code] of [
      [world.review.clientId, reviewCode],
      [world.real.clientId, realCode],
    ]) {
      await world.raw.referralCode.updateMany({
        where: { clientId, retiredAt: null },
        data: { code },
      });
    }

    await expect(
      world.as('real', () => lookUpReferralCode(world.prisma, reviewCode)),
    ).resolves.toMatchObject({ status: 'unknown' });
    await expect(
      world.as('real', () => lookUpReferralCode(world.prisma, realCode)),
    ).resolves.toMatchObject({ status: 'valid' });
  });
});
