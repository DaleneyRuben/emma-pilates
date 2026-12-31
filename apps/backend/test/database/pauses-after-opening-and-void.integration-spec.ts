import { randomUUID } from 'node:crypto';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import {
  startCloseDaysWorld,
  type CloseDaysWorld,
} from './close-days-test-support';
import { at, setOpeningDate } from './opening-date-test-support';
import { fixtures } from './payment-lifecycle-test-support';

const civil = (date: Date) => date.toISOString().slice(0, 10);
const monthly = fixtures.plans.find((p) => p.name === 'Paquete de 8 clases')!;
const quarterly = fixtures.plans.find((p) => p.durationDays === 90)!;

// Review of the pauses (2026-12-30): a pause, a new Opening Date and a void,
// one after another, give back exactly the days each of them took. She has two
// purchases ahead only when she bought the second on the opening day itself.
describe('pauses between a new Opening Date and a voided sale', () => {
  let world: CloseDaysWorld;
  type Buyer = Awaited<ReturnType<CloseDaysWorld['newClient']>>;

  beforeEach(async () => {
    world = await startCloseDaysWorld();
  });
  afterEach(async () => {
    await world?.stop();
  });

  const sell = async (
    client: Buyer,
    plan: { id: string },
    startsOn: string,
    date = '2026-09-22',
  ) => {
    const { id } = await world.commands(at(date)).recordCashPayment(
      {
        clientId: client.clientId,
        planId: plan.id,
        branchId: fixtures.branches[0].id,
        startsOn,
      },
      world.administrator,
      randomUUID(),
    );
    return world.prisma.subscription.findFirstOrThrow({
      where: { paymentId: id },
    });
  };
  const voidPlan = (plan: { paymentId: string | null }, date: string) =>
    createPrismaVoidPayment(world.prisma).voidPayment({
      paymentId: plan.paymentId!,
      reason: 'Error',
      actor: {
        accountId: world.administrator.accountId,
        role: 'ADMINISTRATOR',
        impersonationId: null,
      },
      now: at(date),
    });
  const freeze = async (
    client: Buyer,
    plan: { id: string },
    startsOn: string,
    endsOn: string,
    date: string,
  ) => {
    const commands = world.commands(at(date));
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
  const versionOf = async (id: string) =>
    (await world.prisma.healthPause.findUniqueOrThrow({ where: { id } }))
      .version;
  const endPause = async (id: string, date: string) =>
    world
      .pauses(at(date))
      .end({ id, version: await versionOf(id) }, world.administrator);
  const planDates = async (id: string) => {
    const plan = await world.prisma.subscription.findUniqueOrThrow({
      where: { id },
    });
    return `${civil(plan.startsOn)} → ${civil(plan.endsOn)}`;
  };

  it('does not give back the Freeze of a plan voided meanwhile', async () => {
    const client = await world.newClient('Andrea');
    await setOpeningDate(world, '2026-10-05', '2026-09-21');
    await sell(client, monthly, '2026-10-05');
    const next = await sell(client, quarterly, '2026-11-04', '2026-10-08');
    const freezeId = await freeze(
      client,
      next,
      '2026-11-10',
      '2026-11-15',
      '2026-10-08',
    );
    const pause = await world.grant(
      client.clientId,
      '2026-11-01',
      '2026-11-12',
      { now: at('2026-10-10') },
    );
    await voidPlan(next, '2026-10-12');

    await endPause(pause.id, '2026-10-13');

    await expect(
      world.prisma.freeze.findUniqueOrThrow({
        where: { id: freezeId },
        select: { state: true },
      }),
    ).resolves.toEqual({ state: 'WITHDRAWN' });
  });

  it('brings a sale moved by the Opening Date back to its day when the pause ends', async () => {
    const client = await world.newClient('Andrea');
    await setOpeningDate(world, '2026-10-05', '2026-09-21');
    const plan = await sell(client, monthly, '2026-10-05');
    const confirm = await world.sendTransfer(client, at('2026-10-05'));
    await setOpeningDate(world, '2026-10-20', '2026-10-05');
    const pause = await world.grant(
      client.clientId,
      '2026-11-01',
      '2026-11-10',
      { now: at('2026-10-08') },
    );
    await world.pauses(at('2026-10-09')).change(
      {
        id: pause.id,
        version: await versionOf(pause.id),
        startsOn: new Date('2026-11-01T00:00:00.000Z'),
        endsOn: new Date('2026-11-15T00:00:00.000Z'),
      },
      world.administrator,
    );

    await endPause(pause.id, '2026-10-10');

    await expect(planDates(plan.id)).resolves.toBe('2026-10-20 → 2026-11-18');
    await expect(confirm(at('2026-10-21'))).resolves.toBe('2026-11-19');
  });

  it('takes the days of a voided plan’s Freeze from the plan that had them', async () => {
    const client = await world.newClient('Andrea');
    await setOpeningDate(world, '2026-10-20', '2026-09-21');
    const first = await sell(client, quarterly, '2026-10-20');
    const second = await sell(client, quarterly, '2027-01-18', '2026-10-20');
    await freeze(client, first, '2026-11-10', '2026-11-15', '2026-10-20');
    await freeze(client, second, '2027-01-26', '2027-01-31', '2026-10-20');
    await setOpeningDate(world, '2026-11-02', '2026-10-20');
    await expect(planDates(first.id)).resolves.toBe('2026-11-02 → 2027-02-11');

    await voidPlan(second, '2026-10-21');

    await expect(planDates(first.id)).resolves.toBe('2026-11-02 → 2027-02-05');
  });

  it.each([
    ['Freeze', '2026-10-26'],
    ['health pause', '2026-10-26'],
    // Two of its six days are still inside the plan, until it is voided.
    ['health pause', '2026-10-18'],
  ])(
    'forgets what a %s moved a sale once the Opening Date of %s takes its days',
    async (kind, opening) => {
      const client = await world.newClient('Andrea');
      await setOpeningDate(world, '2026-10-05', '2026-09-21');
      const plan = await sell(client, quarterly, '2026-10-05');
      const confirm = await world.sendTransfer(client, at('2026-10-05'));
      await setOpeningDate(world, '2026-10-12', '2026-10-05');
      if (kind === 'Freeze') {
        await freeze(client, plan, '2026-10-14', '2026-10-19', '2026-10-06');
      } else {
        await world.grant(client.clientId, '2026-10-14', '2026-10-19', {
          now: at('2026-10-06'),
        });
      }
      await setOpeningDate(world, opening, '2026-10-07');

      await voidPlan(plan, '2026-10-08');

      await expect(confirm(at('2026-10-09'))).resolves.toBe('2027-01-03');
    },
  );
});
