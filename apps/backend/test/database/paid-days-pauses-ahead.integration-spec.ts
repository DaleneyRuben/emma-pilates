import {
  daysOf,
  openDaysIn,
} from '../../src/booking/studio-closures/closed-days';
import { readClosedDays } from '../../src/booking/studio-closures/read-closed-days';
import {
  startCarriedPauseWorld,
  type CarriedPauseWorld,
} from './carried-pause-test-support';

type Pause = readonly [string, string];

// Second review of the audit fixes: a pause approved beyond a renewal, and
// everything that may reach it later. Whatever happens, the renewal keeps the
// thirty days she paid for.
describe('the paid days of a renewal with a pause further ahead', () => {
  let world: CarriedPauseWorld;

  beforeAll(async () => {
    world = await startCarriedPauseWorld();
  });
  afterEach(() => world.forgetClosures());
  afterAll(() => world?.stop());

  /** Days of a plan she is neither away nor the studio closed. */
  const usableIn = async (plan: {
    clientId: string;
    startsOn: Date;
    endsOn: Date;
  }) => {
    const where = { clientId: plan.clientId, deletedAt: null };
    const pauses = [
      ...(await world.prisma.healthPause.findMany({ where })),
      ...(await world.prisma.freeze.findMany({
        where: { ...where, state: 'APPROVED' },
      })),
    ];
    return openDaysIn(
      plan,
      new Set([
        ...(await readClosedDays(world.prisma)),
        ...pauses.flatMap(daysOf),
      ]),
    );
  };

  const renewed = async (
    name: string,
    pauses: { freeze?: Pause; health?: Pause },
    startsOn: string,
  ) => {
    const client = await world.newClient(name);
    const { clientId } = client;
    const plan = await world.sell(clientId, '2026-09-01', '2026-11-29', 1);
    if (pauses.freeze !== undefined) {
      const { id } = await world.ask(client, plan, ...pauses.freeze);
      await world.approve(id);
    }
    if (pauses.health !== undefined) {
      await world.grant(clientId, ...pauses.health);
    }
    const sale = await world.renew(clientId, startsOn);
    const pause = (dates: Pause) =>
      world.grant(clientId, ...dates, { now: world.tick() });
    const read = () =>
      world.prisma.subscription.findUniqueOrThrow({
        where: { paymentId: sale },
      });
    const usable = async () => usableIn(await read());
    return { client, plan, sale, pause, usable, read };
  };

  const healthPauseOn = async (clientId: string, startsOn: string) =>
    (await world.livePauses(clientId)).find(({ dates }) =>
      dates.startsWith(startsOn),
    )!;

  describe('with her next transfer in review', () => {
    it('moves it past a pause a health pause made the renewal reach', async () => {
      const one = await renewed(
        'Pausa y transferencia',
        { freeze: ['2026-11-01', '2026-11-10'] },
        '2026-09-21',
      );
      const confirm = await world.sendTransfer(one.client, world.tick());
      await one.pause(['2026-10-01', '2026-10-17']);
      await expect(one.usable()).resolves.toBe(30);

      await expect(confirm(world.tick())).resolves.toBe('2026-11-17');
      await expect(one.usable()).resolves.toBe(30);
    });

    it('moves it past a pause a closure made the renewal reach', async () => {
      const one = await renewed(
        'Cierre y transferencia',
        { freeze: ['2026-10-22', '2026-10-31'] },
        '2026-09-21',
      );
      const confirm = await world.sendTransfer(one.client, world.tick());
      await world.close('2026-10-01', '2026-10-05');
      const { endsOn } = await one.read();
      await expect(one.usable()).resolves.toBe(30);

      const startsOn = await confirm(world.tick());
      expect(new Date(startsOn) > endsOn).toBe(true);
      await expect(one.usable()).resolves.toBe(30);
    });

    it('moves it past a pause a Freeze made the renewal reach', async () => {
      const one = await renewed(
        'Quincena y transferencia',
        { freeze: ['2026-11-01', '2026-11-10'] },
        '2026-09-21',
      );
      const confirm = await world.sendTransfer(one.client, world.tick());
      // Only a Plan of three months takes one.
      const renewal = await world.prisma.subscription.update({
        where: { paymentId: one.sale },
        data: { durationDaysSnapshot: 90 },
      });
      const { id } = await world.freeze(
        renewal,
        'REQUESTED',
        '2026-10-01',
        '2026-10-15',
      );
      await world.approve(id, world.tick());
      await expect(one.usable()).resolves.toBe(30);

      await expect(confirm(world.tick())).resolves.toBe('2026-11-15');
      await expect(one.usable()).resolves.toBe(30);
    });
  });

  describe('with two of them, when it only reaches the first', () => {
    const twoAhead = (name: string, health: Pause) =>
      renewed(
        name,
        { freeze: ['2026-11-10', '2026-11-14'], health },
        '2026-09-25',
      );

    it.each([
      ['five days', ['2026-11-18', '2026-11-22']],
      ['twenty days', ['2026-11-18', '2026-12-07']],
    ] as const)(
      'takes nothing with the second one off, of %s',
      async (name, second) => {
        const one = await twoAhead(`Dos, ${name}`, second);
        await one.pause(['2026-10-01', '2026-10-17']);
        await expect(one.usable()).resolves.toBe(30);

        const { id, version } = await healthPauseOn(
          one.client.clientId,
          '2026-11-18',
        );
        await world
          .pauses(world.tick())
          .end({ id, version }, world.administrator);
        await expect(one.usable()).resolves.toBe(30);
      },
    );

    it('gives the days of the second one once it does reach it', async () => {
      const one = await twoAhead('Dos y otra', ['2026-11-18', '2026-11-22']);
      await one.pause(['2026-10-01', '2026-10-17']);
      await one.pause(['2026-10-20', '2026-10-29']);
      await expect(one.usable()).resolves.toBe(30);
    });
  });

  it('gives the days of a far pause that is brought onto the renewal', async () => {
    const one = await renewed(
      'Pausa lejana',
      { health: ['2026-11-16', '2026-11-28'] },
      '2026-09-28',
    );
    const far = await healthPauseOn(one.client.clientId, '2026-11-16');
    await world.changePause(far, '2026-09-24', '2026-10-06');
    await expect(one.usable()).resolves.toBe(30);

    await world.voidSale(one.sale);
    const plan = await world.prisma.subscription.findUniqueOrThrow({
      where: { id: one.plan.id },
    });
    await expect(usableIn(plan)).resolves.toBe(90);
  });

  it('gives a Freeze back over one she has asked for since', async () => {
    const one = await renewed(
      'Otra pedida',
      { freeze: ['2026-10-05', '2026-10-14'] },
      '2026-10-01',
    );
    const asked = await world.ask(
      one.client,
      one.plan,
      '2026-09-24',
      '2026-09-26',
      world.tick(),
    );
    await world.voidSale(one.sale);
    const freezes = await world.prisma.freeze.findMany({
      where: { clientId: one.client.clientId, deletedAt: null },
      orderBy: { startsOn: 'asc' },
    });
    expect(
      freezes.map(({ id, state, subscriptionId }) => [
        id === asked.id,
        state,
        subscriptionId,
      ]),
    ).toEqual([
      [true, 'WITHDRAWN', one.plan.id],
      [false, 'APPROVED', one.plan.id],
    ]);
    const plan = await world.prisma.subscription.findUniqueOrThrow({
      where: { id: one.plan.id },
    });
    await expect(usableIn(plan)).resolves.toBe(90);
  });
});
