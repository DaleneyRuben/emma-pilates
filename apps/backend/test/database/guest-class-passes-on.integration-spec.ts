import { randomUUID } from 'node:crypto';
import { openGuestPass } from '../../src/booking/payments/open-guest-pass';
import { plan as eightClasses } from './payment-lifecycle-test-support';
import { today } from './health-pause-test-support';
import {
  after,
  startReturnedClassesWorld,
} from './returned-classes-test-support';

type World = Awaited<ReturnType<typeof startReturnedClassesWorld>>;

// Audit finding 4-19 (owner, 2026-12-24): a guest paid for a plan from the
// 23rd and, while the studio reviews it, books with her pass after that day.
describe('the class of a guest pass booked from the start of the plan she paid', () => {
  let world: World;

  beforeAll(async () => {
    world = await startReturnedClassesWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });

  const guestWhoPaid = async (name: string) => {
    const client = await world.newClient(name);
    const host = await world.newClient(`Anfitriona de ${name}`);
    await world.prisma.$transaction((transaction) =>
      openGuestPass(transaction, {
        hostClientId: host.clientId,
        friendClientId: client.clientId,
        authorAccountId: world.administrator.accountId,
        now: today,
      }),
    );
    const pass = await world.prisma.subscription.findFirstOrThrow({
      where: { clientId: client.clientId },
    });
    const buyer = world.commands(after(1));
    const { id: purchaseIntentId } = await buyer.createPurchaseIntent(
      { planId: eightClasses.id, startsOn: '2026-09-23' },
      client,
      randomUUID(),
    );
    const receipt = await world.readyReceipt(client.accountId);
    await buyer.attachReceipt(
      { purchaseIntentId, imageAssetId: receipt.id },
      client,
      randomUUID(),
    );
    const { id: paymentId } = await buyer.submitTransfer(
      { purchaseIntentId },
      client,
      randomUUID(),
    );
    return { client, pass, paymentId };
  };

  const classes = eightClasses.classAllowance;
  const paidPlan = (extra: number) =>
    expect.stringMatching(
      new RegExp(`^2026-09-23 → .+, ${classes} \\+ ${extra}$`),
    ) as string;

  it('confirms for the day she bought and pays the class with the one of the pass', async () => {
    const { client, pass, paymentId } = await guestWhoPaid('Reserva el 24');
    const booking = await world.bookOn(client, '2026-09-24');

    await world.confirm(paymentId);

    await expect(world.plansOf(client)).resolves.toEqual([
      '2026-09-21 → 2026-09-22, 0 + 0',
      paidPlan(0),
    ]);
    await expect(world.paidBy(booking.id, pass.id)).resolves.toBe('BOOKED new');
  });

  it('does the same with a class on the very first day', async () => {
    const { client, pass, paymentId } = await guestWhoPaid('Reserva el 23');
    const booking = await world.bookOn(client, '2026-09-23');
    await world.confirm(paymentId);
    await expect(world.paidBy(booking.id, pass.id)).resolves.toBe('BOOKED new');
  });

  it('gives her that class on the plan when she cancels it in time', async () => {
    const { client, paymentId } = await guestWhoPaid('Cancela a tiempo');
    const booking = await world.bookOn(client, '2026-09-24');
    await world.confirm(paymentId);
    await world.bookings(after(5)).cancel({ bookingId: booking.id }, client);
    await expect(world.plansOf(client)).resolves.toEqual([
      '2026-09-21 → 2026-09-22, 0 + 0',
      paidPlan(1),
    ]);
  });

  it('puts everything back when the sale is voided', async () => {
    const { client, pass, paymentId } = await guestWhoPaid('Anulada');
    const booking = await world.bookOn(client, '2026-09-24');
    const [before] = await world.plansOf(client);
    await world.confirm(paymentId);
    await world.voidSale(paymentId);
    const [restored] = await world.plansOf(client);
    expect(restored).toBe(before);
    await expect(world.paidBy(booking.id, pass.id)).resolves.toBe('BOOKED old');
  });

  it('leaves on the pass a class before the start, or one not booked', async () => {
    const early = await guestWhoPaid('Reserva el 22');
    const booking = await world.bookOn(early.client, '2026-09-22');
    await world.confirm(early.paymentId);
    await expect(world.paidBy(booking.id, early.pass.id)).resolves.toBe(
      'BOOKED old',
    );

    const free = await guestWhoPaid('Sin reservar');
    await world.confirm(free.paymentId);
    await expect(world.plansOf(free.client)).resolves.toEqual([
      '2026-09-21 → 2026-09-22, 0 + 1',
      paidPlan(0),
    ]);
  });
});
