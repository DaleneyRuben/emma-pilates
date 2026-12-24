import {
  startPaidDaysWorld,
  type PaidDaysWorld,
  type Pause,
} from './paid-days-test-support';

const civil = (date: Date) => date.toISOString().slice(0, 10);

// Third review of the audit fixes: her next plan is confirmed already, and
// something moves it onto a pause, or off one.
describe('the paid days of two plans in a row with a pause around them', () => {
  let world: PaidDaysWorld;

  beforeAll(async () => {
    world = await startPaidDaysWorld();
  });
  afterEach(() => world.forgetClosures());
  afterAll(() => world?.stop());

  const withNext = async (name: string, freeze: Pause, pause?: Pause) => {
    const one = await world.renewed(name, { freeze }, '2026-09-21');
    const { clientId } = one.client;
    const confirm = await world.sendTransfer(one.client, world.tick());
    if (pause !== undefined) await one.pause(pause);
    await confirm(world.tick());
    const next = async () =>
      world.prisma.subscription.findFirstOrThrow({
        where: { clientId, endedByVoid: false },
        orderBy: { startsOn: 'desc' },
      });
    const both = async () =>
      Promise.all(
        [await one.read(), await next()].map(async (plan) => [
          `${civil(plan.startsOn)} → ${civil(plan.endsOn)}`,
          await world.usableIn(plan),
        ]),
      );
    return { ...one, clientId, next, both };
  };

  const reached = (name: string) =>
    withNext(name, ['2026-11-01', '2026-11-10'], ['2026-10-01', '2026-10-17']);

  it('gives the next plan the days of the pause a void leaves it on', async () => {
    const one = await reached('Anula');
    expect(await one.both()).toEqual([
      ['2026-09-21 → 2026-11-16', 30],
      ['2026-11-17 → 2026-12-16', 30],
    ]);
    await world.voidSale(one.sale);
    const next = await one.next();
    expect(civil(next.endsOn)).toBe('2026-12-09');
    await expect(world.usableIn(next)).resolves.toBe(30);

    // The pause went with it, so voiding that one too leaves all as it was.
    await world.voidSale(next.paymentId!);
    const first = await world.prisma.subscription.findUniqueOrThrow({
      where: { id: one.plan.id },
    });
    await expect(world.usableIn(first)).resolves.toBe(90);
  });

  it('shares the days again when the pause that moved them goes', async () => {
    const one = await reached('Quita');
    const { id, version } = await world.healthPauseOn(
      one.clientId,
      '2026-10-01',
    );
    const pauses = world.pauses(world.tick());
    const preview = await pauses.previewEnd({ id }, world.administrator);
    await pauses.end({ id, version }, world.administrator);
    expect(await one.both()).toEqual([
      ['2026-09-21 → 2026-10-20', 30],
      ['2026-10-21 → 2026-11-29', 30],
    ]);
    expect(civil(preview.plan.endsOnAfter)).toBe('2026-10-20');
  });

  it('keeps the days of both when a closure moves them over the pause', async () => {
    const one = await withNext('Cierra', ['2026-10-22', '2026-10-31']);
    await world.close('2026-10-01', '2026-10-05');
    expect(await one.both()).toEqual([
      ['2026-09-21 → 2026-11-04', 30],
      ['2026-11-05 → 2026-12-04', 30],
    ]);
  });

  it('keeps the days of both when a pause moves them over another', async () => {
    const one = await withNext('Pausa', ['2026-10-22', '2026-10-31']);
    await one.pause(['2026-10-01', '2026-10-05']);
    expect(await one.both()).toEqual([
      ['2026-09-21 → 2026-11-04', 30],
      ['2026-11-05 → 2026-12-04', 30],
    ]);
    const { id, version } = await world.healthPauseOn(
      one.clientId,
      '2026-10-01',
    );
    await world.pauses(world.tick()).end({ id, version }, world.administrator);
    expect(await one.both()).toEqual([
      ['2026-09-21 → 2026-10-20', 30],
      ['2026-10-21 → 2026-11-29', 30],
    ]);
  });

  it('keeps the days of both when a pause goes from the first to the next', async () => {
    const one = await reached('Pasa');
    const pause = await world.healthPauseOn(one.clientId, '2026-10-01');
    await world.changePause(pause, '2026-11-24', '2026-11-26');
    expect(await one.both()).toEqual([
      ['2026-09-21 → 2026-10-20', 30],
      ['2026-10-21 → 2026-12-02', 30],
    ]);
  });

  it('keeps the start of the next plan when its Freeze was withdrawn', async () => {
    const one = await withNext(
      'Retirada',
      ['2026-10-11', '2026-10-22'],
      ['2026-10-07', '2026-10-18'],
    );
    expect(civil((await one.next()).startsOn)).toBe('2026-11-02');
    await world.voidSale(one.sale);
    const next = await one.next();
    expect([civil(next.startsOn), civil(next.endsOn)]).toEqual([
      '2026-11-02',
      '2026-12-01',
    ]);
  });

  it('leaves the classes the next plan still covers after a void', async () => {
    const one = await reached('Reservada');
    const booking = await world.book(await one.next(), '2026-12-08');
    const outside = await world.book(await one.next(), '2026-12-12');
    await world.prisma.subscription.update({
      where: { id: booking.subscriptionId! },
      data: { remainingClassAllowance: 6 },
    });
    await world.voidSale(one.sale);
    const states = await world.prisma.booking.findMany({
      where: { id: { in: [booking.id, outside.id] } },
      select: { id: true, state: true },
    });
    expect(new Map(states.map(({ id, state }) => [id, state]))).toEqual(
      new Map([
        [booking.id, 'BOOKED'],
        [outside.id, 'CANCELLED'],
      ]),
    );
  });

  it('looks after a plan whose cut was undone as after any other', async () => {
    const one = await world.renewed('Entera otra vez', {}, '2026-09-28');
    const { clientId } = one.client;
    await world.voidSale(one.sale);
    await world.prisma.subscription.update({
      where: { id: one.plan.id },
      data: { remainingClassAllowance: 5 },
    });
    const confirm = await world.sendTransfer(one.client, world.tick());
    await confirm(world.tick());
    await one.pause(['2026-12-05', '2026-12-09']);
    await world.close('2026-10-01', '2026-10-05');
    await world.close('2026-10-06', '2026-10-10');
    const plans = await world.prisma.subscription.findMany({
      where: { clientId, endedByVoid: false },
      orderBy: { startsOn: 'asc' },
    });
    expect(await Promise.all(plans.map(world.usableIn))).toEqual([90, 30]);
  });

  describe('a pause beyond the renewal that is brought onto its first day', () => {
    const brought = async (name: string, dates: Pause) => {
      const one = await world.renewed(
        name,
        { health: ['2026-11-16', '2026-11-28'] },
        '2026-09-28',
      );
      const far = await world.healthPauseOn(one.client.clientId, '2026-11-16');
      await world.changePause(far, ...dates);
      const { startsOn, endsOn } = await one.read();
      return { ...one, dates: `${civil(startsOn)} → ${civil(endsOn)}` };
    };

    it.each([
      ['2026-10-06', '2026-11-05'],
      ['2026-10-16', '2026-11-15'],
    ])('keeps its start, with the pause until %s', async (until, endsOn) => {
      const one = await brought(`Trae ${until}`, ['2026-09-24', until]);
      expect(one.dates).toBe(`2026-09-28 → ${endsOn}`);
      await expect(one.usable()).resolves.toBe(30);

      await world.removePauses(one.client.clientId);
      const plan = await one.read();
      expect([civil(plan.startsOn), civil(plan.endsOn)]).toEqual([
        '2026-09-28',
        '2026-10-27',
      ]);
      await world.voidSale(one.sale);
      const first = await world.prisma.subscription.findUniqueOrThrow({
        where: { id: one.plan.id },
      });
      await expect(world.usableIn(first)).resolves.toBe(90);
    });

    it('gives nothing for days of the plan that had no classes', async () => {
      const one = await brought('Antes', ['2026-09-22', '2026-09-25']);
      expect(one.dates).toBe('2026-09-28 → 2026-10-27');
    });
  });
});
