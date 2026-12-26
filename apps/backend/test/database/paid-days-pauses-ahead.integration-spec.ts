import {
  startPaidDaysWorld,
  type PaidDaysWorld,
  type Pause,
} from './paid-days-test-support';

// Second review of the audit fixes: a pause approved beyond a renewal, and
// everything that may reach it later. Whatever happens, the renewal keeps the
// thirty days she paid for.
describe('the paid days of a renewal with a pause further ahead', () => {
  let world: PaidDaysWorld;

  beforeAll(async () => {
    world = await startPaidDaysWorld();
  });
  afterEach(() => world.forgetClosures());
  afterAll(() => world?.stop());

  describe('with her next transfer in review', () => {
    it('moves it past a pause a health pause made the renewal reach', async () => {
      const one = await world.renewed(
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
      const one = await world.renewed(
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
      const one = await world.renewed(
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
      world.renewed(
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

        const { id, version } = await world.healthPauseOn(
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
    const one = await world.renewed(
      'Pausa lejana',
      { health: ['2026-11-16', '2026-11-28'] },
      '2026-09-28',
    );
    const far = await world.healthPauseOn(one.client.clientId, '2026-11-16');
    await world.changePause(far, '2026-09-24', '2026-10-06');
    await expect(one.usable()).resolves.toBe(30);

    await world.voidSale(one.sale);
    const plan = await world.prisma.subscription.findUniqueOrThrow({
      where: { id: one.plan.id },
    });
    await expect(world.usableIn(plan)).resolves.toBe(90);
  });

  it('gives a Freeze back without days its plan never lost', async () => {
    const one = await world.renewed(
      'Quincena lejana',
      { freeze: ['2026-10-23', '2026-10-30'] },
      '2026-09-21',
    );
    await one.pause(['2026-10-16', '2026-10-27']);
    await world.removePauses(one.client.clientId);
    expect(await world.datesOf(one.client)).toEqual([
      '2026-09-01 → 2026-09-20',
      '2026-09-21 → 2026-10-20',
    ]);
  });

  it('gives a Freeze back over one she has asked for since', async () => {
    const one = await world.renewed(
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
    await expect(world.usableIn(plan)).resolves.toBe(90);
  });
});
