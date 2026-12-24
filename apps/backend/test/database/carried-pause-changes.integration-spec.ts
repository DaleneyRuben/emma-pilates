import { randomUUID } from 'node:crypto';
import { createPrismaCourtesyAccess } from '../../src/booking/payments/prisma-courtesy-access';
import {
  startCarriedPauseWorld,
  type CarriedPauseWorld,
} from './carried-pause-test-support';

// Review of the audit fixes: what happens to a pause, and to its days, when
// something else changes between a renewal and its void.
describe('a pause that went with a renewal, and what came after', () => {
  let world: CarriedPauseWorld;

  beforeAll(async () => {
    world = await startCarriedPauseWorld();
  });
  afterEach(() => world.forgetClosures());
  afterAll(() => world?.stop());

  const paused = async (
    name: string,
    endsOn: string,
    pause: [string, string],
  ) => {
    const client = await world.newClient(name);
    const plan = await world.sell(client.clientId, '2026-09-01', endsOn, 1);
    await world.grant(client.clientId, ...pause);
    return { client, plan };
  };

  describe('the studio closes on days of the pause the first plan kept', () => {
    it('gives each day once when the pause was split', async () => {
      const { client } = await paused('Cierre partido', '2026-11-29', [
        '2026-09-28',
        '2026-10-17',
      ]);
      const sale = await world.renew(client.clientId, '2026-10-03');
      await world.close('2026-09-29', '2026-09-30');
      await world.voidSale(sale);
      expect((await world.datesOf(client))[0]).toBe('2026-09-01 → 2026-12-19');
      await world.removePauses(client.clientId);
      expect((await world.datesOf(client))[0]).toBe('2026-09-01 → 2026-12-01');
    });

    it('gives each day once when the pause stayed whole', async () => {
      const { client } = await paused('Cierre entero', '2026-10-15', [
        '2026-09-23',
        '2026-09-26',
      ]);
      const sale = await world.renew(client.clientId, '2026-09-30');
      await world.close('2026-09-24', '2026-09-25');
      await world.voidSale(sale);
      expect((await world.datesOf(client))[0]).toBe('2026-09-01 → 2026-10-19');
    });

    it('still gives the closed days when that pause is gone', async () => {
      const { client } = await paused('Cierre y quitada', '2026-10-15', [
        '2026-09-23',
        '2026-09-26',
      ]);
      const sale = await world.renew(client.clientId, '2026-09-30');
      await world.close('2026-09-24', '2026-09-25');
      await world.removePauses(client.clientId);
      await world.voidSale(sale);
      expect((await world.datesOf(client))[0]).toBe('2026-09-01 → 2026-10-17');
    });
  });

  it('moves the renewal when the first half of a split pause grows again', async () => {
    const { client } = await paused('Crece la mitad', '2026-11-29', [
      '2026-09-28',
      '2026-10-17',
    ]);
    const sale = await world.renew(client.clientId, '2026-10-03');
    const [first, rest] = await world.livePauses(client.clientId);
    await world
      .pauses(world.tick())
      .end({ id: rest.id, version: rest.version }, world.administrator);
    expect((await world.datesOf(client))[1]).toBe('2026-10-03 → 2026-11-01');

    await world.changePause(first, '2026-09-28', '2026-10-17');
    expect(await world.datesOf(client)).toEqual([
      '2026-09-01 → 2026-10-17',
      '2026-10-18 → 2026-11-16',
    ]);
    await world.voidSale(sale);
    expect((await world.datesOf(client))[0]).toBe('2026-09-01 → 2026-12-19');
  });

  it('gives back a Freeze the pause withdrew on the renewal', async () => {
    const client = await world.newClient('Quincena retirada');
    const plan = await world.sell(
      client.clientId,
      '2026-09-01',
      '2026-11-29',
      1,
    );
    const { id } = await world.ask(client, plan, '2026-10-20', '2026-10-29');
    await world.approve(id);
    await world.grant(client.clientId, '2026-10-05', '2026-10-14');
    const sale = await world.renew(client.clientId, '2026-09-25');
    const [pause] = await world.livePauses(client.clientId);
    await world.changePause(pause, '2026-10-05', '2026-10-30');
    await world.voidSale(sale);
    expect((await world.datesOf(client))[0]).toBe('2026-09-01 → 2026-12-25');

    await world.removePauses(client.clientId);
    expect((await world.datesOf(client))[0]).toBe('2026-09-01 → 2026-12-09');
    await expect(
      world.prisma.freeze.findUniqueOrThrow({ where: { id } }),
    ).resolves.toMatchObject({ subscriptionId: plan.id, state: 'APPROVED' });
  });

  it.each(['courtesy first', 'renewal first'])(
    'gives back the days with a free access in between (%s)',
    async (order) => {
      const { client, plan } = await paused(`Cortesía ${order}`, '2026-10-15', [
        '2026-10-05',
        '2026-10-24',
      ]);
      await world.spend(plan.id);
      await createPrismaCourtesyAccess(world.prisma, {
        now: world.tick,
      }).grant(
        {
          clientId: client.clientId,
          endsOn: new Date('2026-10-10'),
        },
        world.administrator,
        randomUUID(),
      );
      const { paymentId } = await world.prisma.subscription.findFirstOrThrow({
        where: { clientId: client.clientId, id: { not: plan.id } },
      });
      const sale = await world.renew(client.clientId, '2026-10-01');
      expect((await world.datesOf(client))[2]).toBe('2026-10-01 → 2026-11-19');
      const sales = [paymentId!, sale];
      if (order === 'renewal first') sales.reverse();
      for (const id of sales) await world.voidSale(id);
      expect((await world.datesOf(client))[0]).toBe('2026-09-01 → 2026-11-04');
    },
  );

  it.each([
    ['the second, then the third', [0, 1]],
    ['the third, then the second', [1, 0]],
  ])('returns a pause carried twice, voiding %s', async (_, order) => {
    const { client, plan } = await paused(
      `Dos veces ${order[0]}`,
      '2026-10-15',
      ['2026-10-05', '2026-10-24'],
    );
    const sales = [
      await world.renew(client.clientId, '2026-09-21'),
      await world.renew(client.clientId, '2026-10-01'),
    ];
    expect((await world.datesOf(client))[2]).toBe('2026-10-01 → 2026-11-19');
    for (const index of order) await world.voidSale(sales[index]);
    expect((await world.datesOf(client))[0]).toBe('2026-09-01 → 2026-11-04');
    await expect(world.livePauses(client.clientId)).resolves.toEqual([
      expect.objectContaining({
        subscriptionId: plan.id,
        dates: '2026-10-05 → 2026-10-24',
      }),
    ]);
  });

  it('joins a pause that two renewals split', async () => {
    for (const order of [
      [0, 1],
      [1, 0],
    ]) {
      const { client, plan } = await paused(`Tres ${order[0]}`, '2026-11-29', [
        '2026-09-16',
        '2026-10-05',
      ]);
      const sales = [
        await world.renew(client.clientId, '2026-09-21'),
        await world.renew(client.clientId, '2026-09-25'),
      ];
      expect(await world.datesOf(client)).toEqual([
        '2026-09-01 → 2026-09-20',
        '2026-09-21 → 2026-09-24',
        '2026-09-25 → 2026-11-04',
      ]);
      for (const index of order) await world.voidSale(sales[index]);
      expect((await world.datesOf(client))[0]).toBe('2026-09-01 → 2026-12-19');
      await expect(world.livePauses(client.clientId)).resolves.toEqual([
        expect.objectContaining({
          subscriptionId: plan.id,
          dates: '2026-09-16 → 2026-10-05',
        }),
      ]);
    }
  });

  it('joins a pause the first renewal took whole and the second split', async () => {
    const { client, plan } = await paused('Entera y partida', '2026-11-29', [
      '2026-09-24',
      '2026-10-13',
    ]);
    const sales = [
      await world.renew(client.clientId, '2026-09-21'),
      await world.renew(client.clientId, '2026-09-28'),
    ];
    for (const sale of sales) await world.voidSale(sale);
    expect((await world.datesOf(client))[0]).toBe('2026-09-01 → 2026-12-19');
    await expect(world.livePauses(client.clientId)).resolves.toEqual([
      expect.objectContaining({
        subscriptionId: plan.id,
        dates: '2026-09-24 → 2026-10-13',
      }),
    ]);
  });
});
