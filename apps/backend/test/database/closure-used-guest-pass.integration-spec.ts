import { PrismaBookingCommands } from '../../src/booking/commands/prisma-booking-commands';
import { openGuestPass } from '../../src/booking/payments/open-guest-pass';
import {
  startCloseDaysWorld,
  type CloseDaysWorld,
} from './close-days-test-support';
import { at } from './health-pause-test-support';

describe('a closure and the guest class', () => {
  let world: CloseDaysWorld;
  beforeAll(async () => {
    world = await startCloseDaysWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });

  const guestOf = async (name: string) => {
    const host = await world.newClient(`Anfitriona de ${name}`);
    await world.sell(host.clientId, '2026-09-01', '2026-11-29');
    const guest = await world.newClient(name);
    await world.prisma.$transaction((transaction) =>
      openGuestPass(transaction, {
        hostClientId: host.clientId,
        friendClientId: guest.clientId,
        authorAccountId: world.administrator.accountId,
        now: at('2026-09-14'),
      }),
    );
    return guest;
  };

  it('who used her guest class is not told she has more days to use it', async () => {
    const used = await guestOf('Ana Usada');
    const unused = await guestOf('Bea Pendiente');
    const book = async (date: string, now: string) =>
      new PrismaBookingCommands(world.prisma, () => at(now)).create(
        { sessionId: (await world.session(date)).id },
        used,
      );
    const booking = await book('2026-09-18', '2026-09-17');
    await world.prisma.booking.update({
      where: { id: booking.id },
      data: { createdAt: at('2026-09-17') },
    });
    await world.prisma.attendanceRecord.create({
      data: {
        bookingId: booking.id,
        outcome: 'ATTENDED',
        recordedByAccountId: world.administrator.accountId,
        recordedAt: at('2026-09-18'),
      },
    });
    await world.close('2026-09-28', '2026-09-29');

    // Control: who has not booked is told, and the used one cannot book again.
    expect((await world.textsOf(unused.accountId)).join()).toContain(
      'Tienes 2 días más para usar tu clase de invitada.',
    );
    await expect(book('2026-09-24', '2026-09-21')).rejects.toThrow(
      'guest_pass_already_used',
    );

    expect((await world.textsOf(used.accountId)).join()).not.toContain(
      'para usar tu clase de invitada',
    );
  });
});
