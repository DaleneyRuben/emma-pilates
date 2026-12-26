import { createFounderMembershipJob } from '../../src/booking/payments/founder-membership-job';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import {
  startFreezeMovesWorld,
  type FreezeMovesWorld,
} from './freeze-moves-test-support';
import { at, day, today } from './health-pause-test-support';

describe('what a Freeze, a void and a lost discount leave behind', () => {
  let world: FreezeMovesWorld;

  beforeAll(async () => {
    world = await startFreezeMovesWorld();
    await world.setFounderPlaces(1000);
  });
  afterAll(() => world?.stop());

  // Audit finding 4-21: as a health pause does.
  it('offers the seat an approved Freeze leaves to who waits for it', async () => {
    const away = await world.newClient('De viaje');
    const plan = await world.sell(away.clientId, '2026-09-01', '2026-11-29');
    const waiting = await world.newClient('En espera');
    await world.sell(waiting.clientId, '2026-09-01', '2026-11-29');
    const session = await world.session('2026-09-24', 1);
    await world.book(plan, '2026-09-24', { sessionId: session.id });
    await world.prisma.waitlistEntry.create({
      data: {
        sessionId: session.id,
        clientId: waiting.clientId,
        joinedAt: at('2026-09-20'),
        joinedByAccountId: waiting.accountId,
      },
    });

    const { id } = await world.ask(away, plan, '2026-09-23', '2026-09-27');
    await world.approve(id);

    await expect(
      world.prisma.booking.findMany({
        where: { sessionId: session.id, state: 'BOOKED' },
        select: { clientId: true },
      }),
    ).resolves.toEqual([{ clientId: waiting.clientId }]);
  });

  // Audit finding 4-25.
  it('closes a Freeze still asked for when its sale is voided', async () => {
    const client = await world.newClient('Pedida');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-11-29');
    const { id } = await world.ask(client, plan, '2026-09-25', '2026-09-29');

    await createPrismaVoidPayment(world.prisma).voidPayment({
      paymentId: plan.paymentId!,
      reason: 'Error',
      actor: {
        accountId: world.administrator.accountId,
        role: 'ADMINISTRATOR',
        impersonationId: null,
      },
      now: today,
    });

    await expect(
      world.prisma.freeze.findUniqueOrThrow({ where: { id } }),
    ).resolves.toMatchObject({ state: 'WITHDRAWN' });
  });

  // Audit finding 4-30: a pause or a void may give the place back.
  it('tells her each time she loses the discount', async () => {
    const client = await world.newClient('Dos veces');
    await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    const place = await world.prisma.founderMembership.create({
      data: {
        clientId: client.clientId,
        number: 700,
        status: 'ACTIVE',
        since: day('2026-09-01'),
      },
    });
    const morning = (date: string) =>
      createFounderMembershipJob(
        world.prisma,
        () => new Date(`${date}T13:05:00.000Z`),
      ).execute();

    await morning('2026-10-20');
    await world.prisma.founderMembership.update({
      where: { id: place.id },
      data: { status: 'ACTIVE', lostAt: null, reason: null },
    });
    await morning('2026-11-20');

    await expect(
      world.prisma.notification.count({
        where: {
          accountId: client.accountId,
          type: 'founder_membership_lost',
        },
      }),
    ).resolves.toBe(2);
  });
});
