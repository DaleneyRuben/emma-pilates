import { PrismaBookingCommands } from '../../src/booking/commands/prisma-booking-commands';
import { createPrismaObservation } from '../../src/booking/payments/observation/prisma-observation';
import {
  fixtures,
  now,
  PaymentWorld,
  startPaymentWorld,
} from './payment-lifecycle-test-support';

// Booking ADR-0015: an observed Payment holds its Subscription. Bookings made
// before stay and can be cancelled; new ones are refused.
describe('a held Subscription (PostgreSQL)', () => {
  let world: PaymentWorld;

  beforeAll(async () => {
    world = await startPaymentWorld();
  });

  afterAll(async () => {
    await world?.stop();
  });

  const upcoming = fixtures.sessions
    .filter((session) => session.startsAt > new Date('2026-09-22T12:00:00Z'))
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());

  it('keeps her Booking, refuses a new one, and lets her cancel', async () => {
    const { paymentId, client } = await world.confirmedTransfer('Valeria');
    const bookings = new PrismaBookingCommands(world.prisma, () => now);
    const kept = await bookings.create({ sessionId: upcoming[0].id }, client);

    const administrator = await world.staffPrincipal(
      'paola.mendoza@example.com',
    );
    await createPrismaObservation(world.prisma).observe({
      paymentId,
      reason: 'El banco no muestra la transferencia.',
      actor: {
        accountId: administrator.accountId,
        role: 'ADMINISTRATOR',
        impersonationId: null,
      },
      now,
    });

    await expect(
      bookings.create({ sessionId: upcoming[1].id }, client),
    ).rejects.toThrow('Subscription is on hold');
    await expect(
      world.prisma.booking.findUniqueOrThrow({
        where: { id: kept.id },
        select: { state: true },
      }),
    ).resolves.toEqual({ state: 'BOOKED' });

    await bookings.cancel({ bookingId: kept.id }, client);
    await expect(
      world.prisma.booking.findUniqueOrThrow({
        where: { id: kept.id },
        select: { state: true },
      }),
    ).resolves.toEqual({ state: 'CANCELLED' });
  });
});
