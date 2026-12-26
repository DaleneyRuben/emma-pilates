import {
  startCarriedPauseWorld,
  type CarriedPauseWorld,
} from './carried-pause-test-support';
import { at, pauseCodeOf } from './health-pause-test-support';

const civil = (date: Date) => date.toISOString().slice(0, 10);

// Audit finding 4-15 (owner, 2026-12-24): a renewal that begins inside a
// health pause leaves it in two rows. «Terminar» on either closes the pause.
describe('ending a pause two plans share', () => {
  let world: CarriedPauseWorld;

  beforeAll(async () => {
    world = await startCarriedPauseWorld();
  });
  afterAll(() => world?.stop());

  const split = async (name: string) => {
    const client = await world.newClient(name);
    const { clientId } = client;
    const plan = await world.sell(clientId, '2026-09-01', '2026-11-29', 1);
    await world.grant(clientId, '2026-09-23', '2026-10-12');
    const sale = await world.renew(clientId, '2026-09-28');
    const [first, rest] = await world.livePauses(clientId);
    const read = () =>
      world.prisma.subscription.findUniqueOrThrow({
        where: { paymentId: sale },
      });
    const renewal = await read();
    const endsOn = async () => civil((await read()).endsOn);
    // The renewal has the fifteen days of its half.
    expect(await endsOn()).toBe('2026-11-11');
    const notices = async () =>
      (await world.noticesOf(client.accountId)).slice(told);
    const told = (await world.noticesOf(client.accountId)).length;
    return {
      clientId,
      accountId: client.accountId,
      plan,
      sale,
      renewal,
      first,
      rest,
      endsOn,
      notices,
    };
  };

  it.each(['first', 'rest'] as const)(
    'closes both from the %s one, and tells her once',
    async (half) => {
      const one = await split(`Desde ${half}`);
      const { id, version } = one[half];
      const friday = world.pauses(at('2026-09-25'));
      await friday.end({ id, version }, world.administrator);

      const live = await world.livePauses(one.clientId);
      expect(live.map(({ dates }) => dates)).toEqual([
        '2026-09-23 → 2026-09-24',
      ]);
      await expect(one.endsOn()).resolves.toBe('2026-10-27');
      await expect(one.notices()).resolves.toHaveLength(1);
      // The same tap again changes nothing.
      await friday.end({ id, version }, world.administrator);
      await expect(one.notices()).resolves.toHaveLength(1);
      await expect(one.endsOn()).resolves.toBe('2026-10-27');
    },
  );

  it('takes away both when it has not started', async () => {
    const one = await split('Sin empezar');
    const { id, version } = one.rest;
    await world
      .pauses(at('2026-09-22'))
      .end({ id, version }, world.administrator);
    await expect(world.livePauses(one.clientId)).resolves.toEqual([]);
    await expect(one.endsOn()).resolves.toBe('2026-10-27');
    await expect(one.notices()).resolves.toEqual([
      'Tu plan ya no tendrá pausa.',
    ]);
  });

  it('closes what is left once the first plan is over', async () => {
    const one = await split('Ya en el segundo');
    const { id, version } = one.rest;
    await world
      .pauses(at('2026-10-05'))
      .end({ id, version }, world.administrator);
    const live = await world.livePauses(one.clientId);
    expect(live.map(({ dates }) => dates)).toEqual([
      '2026-09-23 → 2026-09-27',
      '2026-09-28 → 2026-10-04',
    ]);
    await expect(one.endsOn()).resolves.toBe('2026-11-03');
  });

  it.each(['first', 'rest'] as const)(
    'shows both plans before it is done, from the %s one',
    async (half) => {
      const one = await split(`Vista ${half}`);
      const friday = world.pauses(at('2026-09-25'));
      const before = await world.livePauses(one.clientId);
      await expect(
        friday.previewEnd({ id: one[half].id }, world.administrator),
      ).resolves.toMatchObject({
        action: 'end',
        startsOn: new Date('2026-09-23'),
        endsOn: new Date('2026-09-24'),
        days: 2,
        canBookFrom: new Date('2026-09-25'),
        plan: { subscriptionId: one.plan.id },
        otherPlans: [
          {
            subscriptionId: one.renewal.id,
            endsOn: new Date('2026-11-11'),
            endsOnAfter: new Date('2026-10-27'),
          },
        ],
        notifiesClient: true,
      });
      // Nothing of it was written.
      await expect(world.livePauses(one.clientId)).resolves.toEqual(before);
      await expect(one.endsOn()).resolves.toBe('2026-11-11');
      await expect(one.notices()).resolves.toEqual([]);
    },
  );

  it('shows the whole pause that goes away before its first day', async () => {
    const one = await split('Vista sin empezar');
    await expect(
      world
        .pauses(at('2026-09-22'))
        .previewEnd({ id: one.first.id }, world.administrator),
    ).resolves.toMatchObject({
      action: 'remove',
      startsOn: new Date('2026-09-23'),
      endsOn: new Date('2026-10-12'),
      days: 20,
      plan: { subscriptionId: one.plan.id },
      otherPlans: [{ subscriptionId: one.renewal.id }],
    });
  });

  it('leaves her every paid day when the renewal is voided after', async () => {
    const one = await split('Se anula');
    const { id, version } = one.first;
    await world
      .pauses(at('2026-09-25'))
      .end({ id, version }, world.administrator);
    await world.voidSale(one.sale);
    const plan = await world.prisma.subscription.findUniqueOrThrow({
      where: { id: one.plan.id },
    });
    // Ninety days from 1 September, and the two she was paused.
    expect(civil(plan.endsOn)).toBe('2026-12-01');
  });

  // Third review: an old screen names one half, and somebody changed the other.
  it('refuses to end it from a screen older than a change of the other half', async () => {
    const one = await split('Cambiada');
    await world.changePause(one.rest, '2026-09-28', '2026-10-20');
    const { id, version } = one.first;
    await expect(
      pauseCodeOf(
        world.pauses(world.tick()).end({ id, version }, world.administrator),
      ),
    ).resolves.toBe('health_pause_changed');
    await expect(world.livePauses(one.clientId)).resolves.toHaveLength(2);
  });

  describe('on the day its second half begins', () => {
    it('says that ending it ends a pause that began before', async () => {
      const one = await split('Vista el 28');
      await expect(
        world
          .pauses(at('2026-09-28'))
          .previewEnd({ id: one.rest.id }, world.administrator),
      ).resolves.toMatchObject({
        action: 'end',
        startsOn: new Date('2026-09-23'),
        endsOn: new Date('2026-09-27'),
        days: 5,
        canBookFrom: new Date('2026-09-28'),
        plan: { endsOnAfter: new Date('2026-10-27') },
      });
    });

    it('tells her that it ended also when her normal pause is back', async () => {
      const one = await split('Vuelve la suya');
      await world.freeze(one.renewal, 'APPROVED', '2026-10-16', '2026-10-20');
      await world.changePause(one.rest, '2026-09-28', '2026-10-17');
      const { id, version } = (await world.livePauses(one.clientId))[1];
      await world
        .pauses(at('2026-09-28'))
        .end({ id, version }, world.administrator);
      await expect(
        world.prisma.notification.findFirst({
          where: { accountId: one.accountId },
          orderBy: { createdAt: 'desc' },
          select: { type: true, title: true, message: true },
        }),
      ).resolves.toEqual({
        type: 'plan_pause_ended',
        title: 'Pausa terminada',
        message: 'Vuelve tu pausa del 16 al 20 oct.',
      });
    });

    it('tells her that it ended, not that there will be none', async () => {
      const one = await split('Aviso el 28');
      const { id, version } = one.rest;
      await world
        .pauses(at('2026-09-28'))
        .end({ id, version }, world.administrator);
      await expect(one.notices()).resolves.toEqual([
        'Tu pausa terminó: ya puedes reservar.',
      ]);
    });
  });

  it('is counted from its first day when it ends in its second half', async () => {
    const one = await split('Vista en octubre');
    await expect(
      world
        .pauses(at('2026-10-05'))
        .previewEnd({ id: one.rest.id }, world.administrator),
    ).resolves.toMatchObject({
      action: 'end',
      startsOn: new Date('2026-09-23'),
      endsOn: new Date('2026-10-04'),
      days: 12,
    });
  });
});
