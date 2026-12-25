import { toClientHealthPausesDto } from '../../src/booking/health-pause/health-pause-transport';
import {
  startCarriedPauseWorld,
  type CarriedPauseWorld,
} from './carried-pause-test-support';
import { at } from './health-pause-test-support';

// Owner, 2026-12-24: a health pause two plans share is one pause on every
// screen of the studio, and the server says which rows are the same one.
describe('the whole pause two plans share', () => {
  let world: CarriedPauseWorld;

  beforeAll(async () => {
    world = await startCarriedPauseWorld();
  });
  afterAll(() => world?.stop());

  const split = async (name: string) => {
    const client = await world.newClient(name);
    const { clientId } = client;
    await world.sell(clientId, '2026-09-01', '2026-11-29', 1);
    await world.grant(clientId, '2026-09-23', '2026-10-12');
    const sale = await world.renew(clientId, '2026-09-28');
    const [first, rest] = await world.livePauses(clientId);
    const list = async (now: string) => {
      const { pauses } = await world
        .pauses(at(now))
        .list({ clientId }, world.administrator);
      return new Map(pauses.map((pause) => [pause.id, pause]));
    };
    const decided = async (now: string) =>
      (
        await world.commands(at(now)).listDecidedFreezes(world.administrator)
      ).flatMap((review) =>
        review.kind === 'health' && review.clientId === clientId
          ? [review]
          : [],
      );
    return { clientId, sale, first, rest, list, decided };
  };

  it('is the same on both rows of her file, with each plan', async () => {
    const one = await split('En la ficha');
    const pauses = await one.list('2026-09-25');
    const whole = pauses.get(one.rest.id)?.wholePause;
    expect(whole).toEqual({
      id: one.first.id,
      state: 'active',
      startsOn: new Date('2026-09-23'),
      endsOn: new Date('2026-10-12'),
      canBookFrom: new Date('2026-10-13'),
      halves: [
        {
          id: one.first.id,
          startsOn: new Date('2026-09-23'),
          endsOn: new Date('2026-09-27'),
          planName: pauses.get(one.first.id)?.planName,
          planEndsOnBefore: pauses.get(one.first.id)?.planEndsOnBefore,
          planEndsOn: pauses.get(one.first.id)?.planEndsOn,
        },
        {
          id: one.rest.id,
          startsOn: new Date('2026-09-28'),
          endsOn: new Date('2026-10-12'),
          planName: pauses.get(one.rest.id)?.planName,
          planEndsOnBefore: new Date('2026-10-27'),
          planEndsOn: new Date('2026-11-11'),
        },
      ],
    });
    expect(pauses.get(one.first.id)?.wholePause).toEqual(whole);
    const sent = toClientHealthPausesDto(
      await world
        .pauses(at('2026-09-25'))
        .list({ clientId: one.clientId }, world.administrator),
    ).pauses.find((pause) => pause.id === one.rest.id);
    expect(sent).toMatchObject({
      state: 'scheduled',
      startsOn: '2026-09-28',
      wholePause: {
        state: 'active',
        startsOn: '2026-09-23',
        halves: [{ endsOn: '2026-09-27' }, { planEndsOn: '2026-11-11' }],
      },
    });
    // What every build reads today stays as it was.
    expect(pauses.get(one.rest.id)).toMatchObject({
      state: 'scheduled',
      startsOn: new Date('2026-09-28'),
      endsOn: new Date('2026-10-12'),
    });
  });

  it('is on both rows of the decided list, and on the one read alone', async () => {
    const one = await split('En Decididas');
    const whole = {
      id: one.first.id,
      state: 'active',
      startsOn: '2026-09-23',
      endsOn: '2026-10-12',
      canBookFrom: '2026-10-13',
      halves: [
        { id: one.first.id, startsOn: '2026-09-23', endsOn: '2026-09-27' },
        { id: one.rest.id, startsOn: '2026-09-28', endsOn: '2026-10-12' },
      ],
    };
    const reviews = await one.decided('2026-09-25');
    expect(reviews).toHaveLength(2);
    for (const { wholePause } of reviews) {
      expect(wholePause).toMatchObject(whole);
    }
    await expect(
      world
        .commands(at('2026-09-25'))
        .readFreezeReview({ freezeId: one.rest.id }, world.administrator),
    ).resolves.toMatchObject({ kind: 'health', wholePause: whole });
  });

  it('is left out of a pause no renewal split, and of two of the same Client', async () => {
    const { clientId } = await world.newClient('Sin partir');
    await world.sell(clientId, '2026-09-01', '2026-11-29', 1);
    await world.grant(clientId, '2026-09-23', '2026-09-27');
    // The next day, and still another pause: dates say nothing.
    await world.grant(clientId, '2026-09-28', '2026-10-02');
    const { pauses } = await world
      .pauses(at('2026-09-25'))
      .list({ clientId }, world.administrator);
    expect(pauses).toHaveLength(2);
    for (const pause of pauses) expect(pause).not.toHaveProperty('wholePause');
    const reviews = (
      await world
        .commands(at('2026-09-25'))
        .listDecidedFreezes(world.administrator)
    ).flatMap((review) =>
      review.kind === 'health' && review.clientId === clientId ? [review] : [],
    );
    expect(reviews).toHaveLength(2);
    for (const review of reviews) {
      expect(review).not.toHaveProperty('wholePause');
    }
  });

  it('is one that ended, with the half that never began under it', async () => {
    const one = await split('Terminada');
    const { id, version } = one.rest;
    await world
      .pauses(at('2026-09-25'))
      .end({ id, version }, world.administrator);
    const pauses = await one.list('2026-09-26');
    for (const row of [one.first, one.rest]) {
      expect(pauses.get(row.id)?.wholePause).toMatchObject({
        id: one.first.id,
        state: 'ended',
        startsOn: new Date('2026-09-23'),
        endsOn: new Date('2026-09-24'),
        halves: [{ id: one.first.id }],
      });
    }
  });

  it('is one that was taken off before it began', async () => {
    const one = await split('Quitada');
    const { id, version } = one.first;
    await world
      .pauses(at('2026-09-22'))
      .end({ id, version }, world.administrator);
    const pauses = await one.list('2026-09-22');
    for (const row of [one.first, one.rest]) {
      expect(pauses.get(row.id)?.wholePause).toMatchObject({
        id: one.first.id,
        state: 'removed',
        startsOn: new Date('2026-09-23'),
        endsOn: new Date('2026-10-12'),
        halves: [{ id: one.first.id }, { id: one.rest.id }],
      });
    }
  });

  // Review: two pauses once days open between the halves, also when gone.
  it.each(['first', 'rest'] as const)(
    'keeps apart the %s one, taken off after the halves were moved apart',
    async (half) => {
      const one = await split(`Aparte ${half}`);
      await world.changePause(one.rest, '2026-10-05', '2026-10-14');
      const { id, version } = (await world.livePauses(one.clientId)).find(
        (pause) => pause.id === one[half].id,
      )!;
      await world
        .pauses(at('2026-09-22'))
        .end({ id, version }, world.administrator);
      const pauses = await one.list('2026-09-22');
      for (const row of [one.first, one.rest]) {
        expect(pauses.get(row.id)?.wholePause).toMatchObject({
          id: row.id,
          state: row.id === id ? 'removed' : 'scheduled',
          halves: [{ id: row.id }],
        });
      }
    },
  );

  it('is one row again once the renewal is voided', async () => {
    const one = await split('Anulada');
    await world.voidSale(one.sale);
    const [live, ...others] = await world.livePauses(one.clientId);
    expect(others).toEqual([]);
    const pauses = await one.list('2026-09-25');
    // The end its plan has once the void gave its days back.
    const { endsOn } = await world.prisma.subscription.findUniqueOrThrow({
      where: { id: live.subscriptionId },
    });
    expect(pauses.get(live.id)?.planEndsOn).toEqual(endsOn);
    expect(pauses.get(live.id)?.wholePause?.halves[0].planEndsOn).toEqual(
      endsOn,
    );
    for (const row of [one.first, one.rest]) {
      expect(pauses.get(row.id)?.wholePause).toMatchObject({
        id: live.id,
        startsOn: new Date('2026-09-23'),
        endsOn: new Date('2026-10-12'),
        halves: [{ id: live.id }],
      });
    }
  });
});
