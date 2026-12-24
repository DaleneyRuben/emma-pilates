import { clientSubscriptionFreezeReads } from '../../src/booking/client/client-subscription-freeze-reads';
import { findApprovedFreeze } from '../../src/booking/commands/eligible-subscription';
import { readPlanPauses } from '../../src/booking/health-pause/live-pauses';
import {
  startCarriedPauseWorld,
  type CarriedPauseWorld,
} from './carried-pause-test-support';
import { at, day, today } from './health-pause-test-support';

// Review of the audit fixes: a renewal that begins inside a pause splits it
// between two plans. To her it is still one pause.
describe('a pause two plans share', () => {
  let world: CarriedPauseWorld;

  beforeAll(async () => {
    world = await startCarriedPauseWorld();
  });
  afterAll(() => world?.stop());

  const split = async (name: string) => {
    const client = await world.newClient(name);
    const plan = await world.sell(
      client.clientId,
      '2026-09-01',
      '2026-11-29',
      1,
    );
    await world.grant(client.clientId, '2026-09-23', '2026-10-12');
    await world.renew(client.clientId, '2026-09-28');
    const [first, rest] = await world.livePauses(client.clientId);
    expect([first.dates, rest.dates]).toEqual([
      '2026-09-23 → 2026-09-27',
      '2026-09-28 → 2026-10-12',
    ]);
    const lastNotice = async () =>
      (await world.noticesOf(client.accountId)).at(-1);
    return { client, plan, first, rest, lastNotice };
  };

  it('reads as one, to her and to reception', async () => {
    const { client, plan } = await split('Una sola');
    const { clientId } = client;
    await expect(
      readPlanPauses(world.prisma, [clientId], day('2026-09-24')),
    ).resolves.toEqual(
      new Map([
        [
          clientId,
          {
            startsOn: day('2026-09-23'),
            endsOn: day('2026-10-12'),
            running: true,
          },
        ],
      ]),
    );
    await expect(
      clientSubscriptionFreezeReads(world.prisma, () => today).readFreeze(
        plan.id,
      ),
    ).resolves.toMatchObject({ startsOn: '2026-09-23', endsOn: '2026-10-12' });
    await expect(
      world.prisma.$transaction((transaction) =>
        findApprovedFreeze(transaction, {
          clientId,
          onDate: at('2026-09-24'),
        }),
      ),
    ).resolves.toEqual({ endsOn: day('2026-10-12') });
  });

  it('tells her the whole pause when one half changes', async () => {
    const { rest, lastNotice } = await split('Cambia el resto');
    await world.changePause(rest, '2026-09-28', '2026-10-15');
    await expect(lastNotice()).resolves.toBe(
      'Tu plan estará en pausa del 23 sep al 15 oct.',
    );
  });

  it('never says it is over while the other half stands', async () => {
    const later = await split('Termina la primera');
    const friday = at('2026-09-25');
    const onFriday = world.pauses(friday);
    await onFriday.end(
      { id: later.first.id, version: later.first.version },
      world.administrator,
    );
    await expect(later.lastNotice()).resolves.toBe(
      'Tu plan estará en pausa del 28 sep al 12 oct.',
    );
    await world
      .pauses(new Date(friday.getTime() + 1_000))
      .end(
        { id: later.rest.id, version: later.rest.version },
        world.administrator,
      );
    await expect(later.lastNotice()).resolves.toBe(
      'Tu plan ya no tendrá pausa.',
    );

    const now = await split('Quita la segunda');
    await onFriday.end(
      { id: now.rest.id, version: now.rest.version },
      world.administrator,
    );
    await expect(now.lastNotice()).resolves.toBe(
      'Tu plan está en pausa hasta el 27 sep.',
    );
  });
});
