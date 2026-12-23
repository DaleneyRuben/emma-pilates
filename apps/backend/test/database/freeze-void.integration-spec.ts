import { clientSubscriptionFreezeReads } from '../../src/booking/client/client-subscription-freeze-reads';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import { createFreezeReads } from '../../src/booking/payments/prisma-freeze-reads';
import {
  at,
  startHealthPauseWorld,
  today,
  type HealthPauseWorld,
} from './health-pause-test-support';

// booking ADR-0010 (owner 2026-12-22, «Sí, que termine»): voiding the sale of
// a paused plan ends its Freeze, and the next plan comes back.
describe('voiding the sale of a frozen plan', () => {
  let world: HealthPauseWorld;

  beforeAll(async () => {
    world = await startHealthPauseWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });

  type Buyer = Awaited<ReturnType<HealthPauseWorld['newClient']>>;
  type Plan = Awaited<ReturnType<HealthPauseWorld['sell']>>;
  const approve = async (
    client: Buyer,
    plan: Plan,
    startsOn: string,
    endsOn: string,
  ) => {
    const commands = world.commands(today);
    const { id } = await commands.requestFreeze(
      { subscriptionId: plan.id, startsOn, endsOn, reason: 'Viaje' },
      client,
    );
    await commands.decideFreeze(
      { freezeId: id, decision: 'approved' },
      world.administrator,
    );
    return id;
  };
  const voidSale = (plan: Plan, now: Date) =>
    createPrismaVoidPayment(world.prisma).voidPayment({
      paymentId: plan.paymentId!,
      reason: 'Error',
      actor: {
        accountId: world.administrator.accountId,
        role: 'ADMINISTRATOR',
        impersonationId: null,
      },
      now,
    });
  const nextOf = async (client: Buyer) =>
    (await world.plansOf(client.clientId))[1].slice(0, 23);
  const freezeOf = async (id: string) => {
    const row = await world.prisma.freeze.findUniqueOrThrow({ where: { id } });
    return `${row.state} ${row.endsOn.toISOString().slice(0, 10)}`;
  };
  const twoPlans = async (name: string) => {
    const client = await world.newClient(name);
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    const next = await world.sell(client.clientId, '2026-10-01', '2026-10-30');
    return { client, plan, next };
  };

  it('takes it off when it had not started', async () => {
    const { client, plan } = await twoPlans('Sin empezar');
    const id = await approve(client, plan, '2026-09-23', '2026-09-27');
    await expect(nextOf(client)).resolves.toBe('2026-10-06 → 2026-11-04');

    await voidSale(plan, today);

    await expect(nextOf(client)).resolves.toBe('2026-10-01 → 2026-10-30');
    await expect(freezeOf(id)).resolves.toBe('WITHDRAWN 2026-09-27');
    await expect(
      createFreezeReads(world.prisma, () => today).readFreezeReview(
        { freezeId: id },
        world.administrator,
      ),
    ).resolves.toMatchObject({
      state: 'withdrawn',
      planEndsOn: '2026-09-30',
      planEndsOnAfter: null,
      decidedByName: 'Paola Mendoza',
    });
  });

  it('ends it yesterday when it was running, and keeps those days', async () => {
    const { client, plan } = await twoPlans('A la mitad');
    const id = await approve(client, plan, '2026-09-23', '2026-09-27');

    await voidSale(plan, at('2026-09-25'));

    await expect(nextOf(client)).resolves.toBe('2026-10-03 → 2026-11-01');
    await expect(freezeOf(id)).resolves.toBe('APPROVED 2026-09-24');
  });

  it('leaves everything when it was already over', async () => {
    const { client, plan } = await twoPlans('Terminada');
    const id = await approve(client, plan, '2026-09-23', '2026-09-27');

    await voidSale(plan, at('2026-09-28'));

    await expect(nextOf(client)).resolves.toBe('2026-10-06 → 2026-11-04');
    await expect(freezeOf(id)).resolves.toBe('APPROVED 2026-09-27');
  });

  it('brings a sale still to confirm back too', async () => {
    const client = await world.newClient('Transferencia y anulada');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    const confirm = await world.sendTransfer(client);
    await approve(client, plan, '2026-09-23', '2026-09-27');

    await voidSale(plan, at('2026-09-25'));

    await expect(confirm(at('2026-09-25'))).resolves.toBe('2026-10-03');
  });

  it('returns a class the next plan no longer reaches', async () => {
    const { client, plan, next } = await twoPlans('Al final del siguiente');
    await approve(client, plan, '2026-09-23', '2026-09-27');
    const last = await world.book(next, '2026-11-03');

    await voidSale(plan, today);

    await expect(
      world.prisma.booking.findUniqueOrThrow({ where: { id: last.id } }),
    ).resolves.toMatchObject({ state: 'CANCELLED' });
    await expect(
      world.prisma.subscription.findUniqueOrThrow({ where: { id: next.id } }),
    ).resolves.toMatchObject({
      // The fixture's Booking spends none, so the returned one is one more.
      remainingClassAllowance: next.remainingClassAllowance + 1,
    });
  });

  it('ends both when a health pause had cut it short', async () => {
    const { client, plan } = await twoPlans('Las dos');
    const id = await approve(client, plan, '2026-09-22', '2026-09-28');
    // Granted while it runs, for days still ahead: it keeps 22 to 25.
    await world.grant(client.clientId, '2026-09-26', '2026-09-27', {
      now: at('2026-09-23'),
    });
    await expect(freezeOf(id)).resolves.toBe('APPROVED 2026-09-25');

    await voidSale(plan, at('2026-09-24'));

    // Only 22 and 23 were paused.
    await expect(freezeOf(id)).resolves.toBe('APPROVED 2026-09-23');
    await expect(nextOf(client)).resolves.toBe('2026-10-03 → 2026-11-01');
  });

  it('brings back what was sold while a health pause had it off', async () => {
    const client = await world.newClient('Vendida en medio');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    const id = await approve(client, plan, '2026-09-23', '2026-09-29');
    const pause = await world.grant(
      client.clientId,
      '2026-09-23',
      '2026-09-25',
    );
    const confirm = await world.sendTransfer(client);
    await world.pauses().end({ id: pause.id, version: 1 }, world.administrator);
    await expect(freezeOf(id)).resolves.toBe('APPROVED 2026-09-29');
    // Its review reads the approval again.
    await expect(
      createFreezeReads(world.prisma, () => today).readFreezeReview(
        { freezeId: id },
        world.administrator,
      ),
    ).resolves.toMatchObject({
      planEndsOn: '2026-09-30',
      planEndsOnAfter: '2026-10-07',
    });

    await voidSale(plan, today);

    await expect(confirm(today)).resolves.toBe('2026-10-01');
  });

  it('looks at the other pauses once everything came back', async () => {
    const { client, plan } = await twoPlans('Otra pausa después');
    await approve(client, plan, '2026-09-22', '2026-09-28');
    const now = at('2026-09-23');
    await world.grant(client.clientId, '2026-09-26', '2026-09-26', { now });
    // The next plan starts on 6 October, and has a pause from that day.
    await expect(nextOf(client)).resolves.toBe('2026-10-06 → 2026-11-04');
    await world.grant(client.clientId, '2026-10-06', '2026-10-07', { now });

    await voidSale(plan, at('2026-09-24'));

    await expect(nextOf(client)).resolves.toBe('2026-10-03 → 2026-11-03');
  });

  it('keeps a class the next plan covers once everything came back', async () => {
    const { client, plan, next } = await twoPlans('Clase que se queda');
    await approve(client, plan, '2026-09-22', '2026-09-28');
    const now = at('2026-09-23');
    // Cuts the Freeze to the 25th: the next plan starts on 6 October.
    await world.grant(client.clientId, '2026-09-26', '2026-09-26', { now });
    const { id: bookingId } = await world.book(next, '2026-10-06');

    await voidSale(plan, at('2026-09-24'));

    await expect(nextOf(client)).resolves.toBe('2026-10-03 → 2026-11-01');
    await expect(
      world.prisma.booking.findUniqueOrThrow({
        where: { id: bookingId },
        select: { state: true },
      }),
    ).resolves.toEqual({ state: 'BOOKED' });
  });

  it('stops announcing a next plan whose own sale was voided', async () => {
    const client = await world.newClient('Próximo anulado');
    await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    const confirm = await world.sendTransfer(client);
    await confirm(today);
    const next = await world.prisma.subscription.findFirstOrThrow({
      where: {
        clientId: client.clientId,
        startsOn: new Date('2026-10-01T00:00:00.000Z'),
      },
    });
    const queued = () =>
      clientSubscriptionFreezeReads(
        world.prisma,
        () => today,
      ).readQueuedPlanStart(
        client.clientId,
        new Date('2026-09-30T00:00:00.000Z'),
      );
    await expect(queued()).resolves.toMatchObject({ startsOn: '2026-10-01' });

    await voidSale(next, today);

    await expect(queued()).resolves.toBeNull();
  });
});
