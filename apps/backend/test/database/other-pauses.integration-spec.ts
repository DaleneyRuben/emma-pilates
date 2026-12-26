import { findApprovedFreeze } from '../../src/booking/commands/eligible-subscription';
import { loadClientSubscription } from '../../src/booking/client/client-subscription';
import { clientSubscriptionFreezeReads } from '../../src/booking/client/client-subscription-freeze-reads';
import { createPrismaAdministratorClients } from '../../src/booking/clients/prisma-administrator-clients';
import { addCivilDays } from '../../src/time/bolivia-time';
import {
  at,
  day,
  startHealthPauseWorld,
  today,
  type HealthPauseWorld,
} from './health-pause-test-support';

type Person = Awaited<ReturnType<HealthPauseWorld['newClient']>>;

// Orchestrator, 2026-12-24: she can have two pauses apart, and the app has to
// lock the days of both. Which one is for her health is never said.
describe('her pauses besides the one Mi plan shows', () => {
  let world: HealthPauseWorld;

  beforeAll(async () => {
    world = await startHealthPauseWorld();
  });
  afterAll(() => world?.stop());

  const viewOf = (person: Person, now = today) => {
    const clients = createPrismaAdministratorClients(world.prisma);
    return loadClientSubscription({
      principal: person,
      today: day(now.toISOString().slice(0, 10)),
      findActiveSubscription: (id, on) =>
        clients.findActiveSubscription(id, on),
      findLatestSubscription: (id) => clients.findLatestSubscription(id),
      findFutureSubscription: (id, on) =>
        clients.findFutureSubscription(id, on),
      ...clientSubscriptionFreezeReads(world.prisma, () => now),
    });
  };
  const inTheApp = async (person: Person, now?: Date) => {
    const { freeze, otherPauses } = await viewOf(person, now);
    return {
      first: freeze && [freeze.startsOn, freeze.endsOn],
      others: otherPauses?.map(({ startsOn, endsOn }) => [startsOn, endsOn]),
    };
  };
  /** The days the server refuses must be the days the app can lock. */
  const expectSameDays = async (person: Person, from: string, days: number) => {
    const { freeze, otherPauses = [] } = await viewOf(person);
    const known = [
      ...(freeze?.state === 'approved' ? [freeze] : []),
      ...otherPauses,
    ];
    for (let count = 0; count < days; count += 1) {
      const date = addCivilDays(day(from), count);
      const civil = date.toISOString().slice(0, 10);
      const refused = await findApprovedFreeze(world.prisma, {
        clientId: person.clientId,
        onDate: at(civil),
      });
      expect([
        civil,
        known.some((one) => one.startsOn <= civil && civil <= one.endsOn),
      ]).toEqual([civil, refused !== null]);
    }
  };

  it('has the health pause after a normal one, until the first is over', async () => {
    const client = await world.newClient('Dos en un plan');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-11-29');
    await world.freeze(plan, 'APPROVED', '2026-09-19', '2026-09-24');
    await world.grant(client.clientId, '2026-09-27', '2026-10-02');

    await expect(inTheApp(client)).resolves.toEqual({
      first: ['2026-09-19', '2026-09-24'],
      others: [['2026-09-27', '2026-10-02']],
    });
    await expectSameDays(client, '2026-09-21', 16);
    await expect(inTheApp(client, at('2026-09-25'))).resolves.toEqual({
      first: ['2026-09-27', '2026-10-02'],
      others: undefined,
    });
  });

  it('has the normal one after a health pause', async () => {
    const client = await world.newClient('Salud primero');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-11-29');
    await world.freeze(plan, 'APPROVED', '2026-10-05', '2026-10-09');
    await world.grant(client.clientId, '2026-09-21', '2026-09-25');

    const { otherPauses } = await viewOf(client);
    // Only its dates: nothing says of either which kind it is.
    expect(otherPauses).toEqual([
      { startsOn: '2026-10-05', endsOn: '2026-10-09' },
    ]);
    await expectSameDays(client, '2026-09-21', 24);
  });

  it('has one in the plan in force and another in the next plan', async () => {
    const client = await world.newClient('Una en cada plan');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    const next = await world.sell(client.clientId, '2026-10-01', '2026-10-30');
    await world.freeze(plan, 'APPROVED', '2026-09-22', '2026-09-24');
    const { id } = await world.grant(
      client.clientId,
      '2026-10-06',
      '2026-10-10',
    );
    await expect(
      world.prisma.healthPause.findUniqueOrThrow({
        where: { id },
        select: { subscriptionId: true },
      }),
    ).resolves.toEqual({ subscriptionId: next.id });

    await expect(inTheApp(client)).resolves.toEqual({
      first: ['2026-09-22', '2026-09-24'],
      others: [['2026-10-06', '2026-10-10']],
    });
    await expectSameDays(client, '2026-09-21', 24);
  });

  it('has every one of three, the nearest first', async () => {
    const client = await world.newClient('Tres pausas');
    await world.sell(client.clientId, '2026-09-01', '2026-11-29');
    await world.grant(client.clientId, '2026-10-20', '2026-10-22');
    await world.grant(client.clientId, '2026-10-06', '2026-10-10');
    await world.grant(client.clientId, '2026-09-22', '2026-09-24');

    await expect(inTheApp(client)).resolves.toEqual({
      first: ['2026-09-22', '2026-09-24'],
      others: [
        ['2026-10-06', '2026-10-10'],
        ['2026-10-20', '2026-10-22'],
      ],
    });
  });

  // A renewal had taken the normal one to the next plan.
  it('has the days before the one shown, with none free between them', async () => {
    const client = await world.newClient('Pegada por delante');
    await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    const next = await world.sell(client.clientId, '2026-10-01', '2026-11-30');
    await world.freeze(next, 'APPROVED', '2026-10-05', '2026-10-14');
    await world.grant(client.clientId, '2026-10-15', '2026-10-20');

    await expect(inTheApp(client)).resolves.toEqual({
      first: ['2026-10-15', '2026-10-20'],
      others: [['2026-10-05', '2026-10-14']],
    });
    await expectSameDays(client, '2026-09-21', 40);
  });

  it('has the normal one of the next plan, whatever became of a request', async () => {
    const client = await world.newClient('Solo en el siguiente');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    const next = await world.sell(client.clientId, '2026-10-01', '2026-11-30');
    await world.freeze(next, 'APPROVED', '2026-10-05', '2026-10-14');
    const others = [['2026-10-05', '2026-10-14']];
    await expect(inTheApp(client)).resolves.toEqual({ first: null, others });
    await expectSameDays(client, '2026-09-21', 40);

    await world.freeze(plan, 'REQUESTED', '2026-09-25', '2026-09-27');
    await expect(inTheApp(client)).resolves.toMatchObject({ others });
    await expectSameDays(client, '2026-09-21', 40);
  });

  it('has them in a plan that starts later too', async () => {
    const client = await world.newClient('Empieza después');
    const plan = await world.sell(client.clientId, '2026-10-01', '2026-11-30');
    await world.freeze(plan, 'APPROVED', '2026-10-05', '2026-10-09');
    await world.grant(client.clientId, '2026-10-15', '2026-10-20');

    await expect(viewOf(client)).resolves.toMatchObject({ startsLater: true });
    await expect(inTheApp(client)).resolves.toEqual({
      first: ['2026-10-05', '2026-10-09'],
      others: [['2026-10-15', '2026-10-20']],
    });
    await expectSameDays(client, '2026-09-21', 40);
  });

  it('says nothing of one pause, nor of two with no day between them', async () => {
    const one = await world.newClient('Una sola');
    await world.sell(one.clientId, '2026-09-01', '2026-11-29');
    await world.grant(one.clientId, '2026-09-22', '2026-09-24');
    await expect(viewOf(one)).resolves.not.toHaveProperty('otherPauses');

    await world.grant(one.clientId, '2026-09-25', '2026-09-28');
    await expect(inTheApp(one)).resolves.toEqual({
      first: ['2026-09-22', '2026-09-28'],
      others: undefined,
    });
  });

  it('leaves out one that was taken off and a request in review', async () => {
    const client = await world.newClient('Quitada');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-11-29');
    await world.grant(client.clientId, '2026-09-22', '2026-09-24');
    const { id } = await world.grant(
      client.clientId,
      '2026-10-06',
      '2026-10-10',
    );
    await world.pauses().end({ id, version: 1 }, world.administrator);
    await world.freeze(plan, 'REQUESTED', '2026-10-12', '2026-10-14');
    await expect(viewOf(client)).resolves.not.toHaveProperty('otherPauses');
  });
});
