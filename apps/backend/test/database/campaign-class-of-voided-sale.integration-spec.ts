import { randomUUID } from 'node:crypto';
import { PrismaBookingCommands } from '../../src/booking/commands/prisma-booking-commands';
import { createPrismaCampaignGrant } from '../../src/booking/payments/prisma-campaign-grant';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import { auditActorOf } from '../../src/system-identity/authentication/audit-actor';
import type { AuthenticatedPrincipal } from '../../src/system-identity/authentication/resolve-authenticated-principal';
import {
  fixtures,
  hour,
  now,
  plan,
  startPaymentWorld,
  type PaymentWorld,
} from './payment-lifecycle-test-support';

const day = 24 * hour;
const branchId = fixtures.branches.find((b) => b.name === 'Centro')!.id;
const at = (hours: number) => new Date(now.getTime() + hours * hour);

// Booking ADR-0014: voiding the sale whose Plan collected the campaign's
// classes owes them again while unspent. One that only held a class still
// ahead was not taken, as the gift class.
describe('the campaign class of a voided sale', () => {
  let world: PaymentWorld;
  let admin: AuthenticatedPrincipal;
  let assistant: AuthenticatedPrincipal;
  const fourClasses = randomUUID();

  beforeAll(async () => {
    world = await startPaymentWorld();
    admin = await world.staffPrincipal('paola.mendoza@example.com');
    assistant = await world.staffPrincipal('camila.rojas@example.com');
    await world.prisma.plan.create({
      data: {
        id: fourClasses,
        name: 'Paquete de 4 clases',
        durationDays: 30,
        classAllowance: 4,
        priceCentavos: 32_000,
        displayOrder: 91,
      },
    });
  });
  afterAll(async () => {
    await world?.stop();
  });

  const sell = async (clientId: string, planId: string, when: Date) => {
    const { id } = await world
      .commands(when)
      .recordCashPayment(
        { clientId, planId, branchId },
        assistant,
        randomUUID(),
      );
    return world.prisma.subscription.findFirstOrThrow({
      where: { paymentId: id },
    });
  };
  const campaignClasses = (clientId: string) =>
    world.prisma.allowanceAdjustment.findMany({
      where: { clientId, reason: 'CAMPAIGN', deletedAt: null },
      select: { classes: true, subscriptionId: true },
    });
  const freeSessions = async (count: number) => {
    const sessions = await world.prisma.session.findMany({
      where: {
        state: 'SCHEDULED',
        startsAt: { gt: at(3), lt: new Date(now.getTime() + 6 * day) },
        bookings: { none: { state: 'BOOKED' } },
        waitlistEntries: { none: {} },
      },
      orderBy: { startsAt: 'asc' },
    });
    const apart: typeof sessions = [];
    for (const one of sessions)
      if (apart.every((other) => other.endsAt <= one.startsAt)) apart.push(one);
    return apart.slice(0, count);
  };
  const bookClasses = async (
    client: Awaited<ReturnType<PaymentWorld['newClient']>>,
    count: number,
  ) => {
    for (const { id } of await freeSessions(count)) {
      await new PrismaBookingCommands(world.prisma, () => at(1)).create(
        { sessionId: id },
        client,
      );
    }
    // The database stamps them with the real day, months after this one.
    await world.prisma.booking.updateMany({
      where: { clientId: client.clientId },
      data: { createdAt: now },
    });
  };

  it.each([
    ['with one class of the Plan left to book', 4, false],
    ['with every class booked for later days', 5, false],
    ['but not once she took all of them', 5, true],
  ])('goes to her next Plan %s', async (_, booked, taken) => {
    const ana = await world.newClient(`Ana ${randomUUID().slice(0, 4)}`);
    await createPrismaCampaignGrant(world.prisma, () => now).grant(
      { name: 'Navidad', classes: 1, idempotencyKey: randomUUID() },
      admin,
    );
    const wrong = await sell(ana.clientId, fourClasses, now);
    await expect(campaignClasses(ana.clientId)).resolves.toEqual([
      { classes: 1, subscriptionId: wrong.id },
    ]);
    await bookClasses(ana, booked);

    const voidedAt = taken ? at(8 * 24) : at(2);
    await createPrismaVoidPayment(world.prisma).voidPayment({
      paymentId: wrong.paymentId!,
      reason: 'Era el plan de 8',
      actor: auditActorOf(admin),
      now: voidedAt,
    });
    const right = await sell(
      ana.clientId,
      plan.id,
      new Date(voidedAt.getTime() + hour),
    );

    await expect(campaignClasses(ana.clientId)).resolves.toEqual([
      { classes: 1, subscriptionId: taken ? wrong.id : right.id },
    ]);
  });

  it('goes to the next Plan she had already paid', async () => {
    const ana = await world.newClient(`Ana ${randomUUID().slice(0, 4)}`);
    await createPrismaCampaignGrant(world.prisma, () => now).grant(
      { name: 'Navidad', classes: 1, idempotencyKey: randomUUID() },
      admin,
    );
    const wrong = await sell(ana.clientId, fourClasses, now);
    const next = await sell(ana.clientId, plan.id, at(1));
    await createPrismaVoidPayment(world.prisma).voidPayment({
      paymentId: wrong.paymentId!,
      reason: 'Era el plan de 8',
      actor: auditActorOf(admin),
      now: at(2),
    });

    await expect(campaignClasses(ana.clientId)).resolves.toEqual([
      { classes: 1, subscriptionId: next.id },
    ]);
  });
});
