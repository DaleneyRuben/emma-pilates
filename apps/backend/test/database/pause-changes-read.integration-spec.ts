import {
  startCarriedPauseWorld,
  type CarriedPauseWorld,
} from './carried-pause-test-support';
import { dates } from './health-pause-test-support';

// Decided 2026-12-24 (audit 4-15): «La cambió» is who changed the days of a
// pause. A sale that takes the pause to another plan, and the void that hands
// it back, keep its days, so neither is in the history the screens read.
describe('who changed a pause that a sale took and a void handed back', () => {
  let world: CarriedPauseWorld;

  beforeAll(async () => {
    world = await startCarriedPauseWorld();
  });
  afterAll(() => world?.stop());

  const paused = async (name: string, startsOn: string, endsOn: string) => {
    const { clientId } = await world.newClient(name);
    await world.sell(clientId, '2026-09-01', '2026-11-29', 1);
    await world.grant(clientId, startsOn, endsOn);
    return clientId;
  };

  const history = async (clientId: string) => {
    const [{ id }] = await world.livePauses(clientId);
    const { pauses } = await world
      .pauses(world.tick())
      .list({ clientId }, world.administrator);
    const pause = pauses.find((one) => one.id === id)!;
    return {
      planEndsOn: pause.planEndsOn.toISOString().slice(0, 10),
      changes: pause.changes.map(({ kind, startsOn, endsOn }) =>
        [kind, startsOn, endsOn]
          .map((one) =>
            one instanceof Date ? one.toISOString().slice(0, 10) : one,
          )
          .join(' '),
      ),
    };
  };

  const granted = 'granted 2026-09-23 2026-10-12';
  // The renewal's own cut stays: the screens read there who gave the other half.
  const cut = 'changed 2026-09-23 2026-09-27';

  it('leaves out the void that joins the two halves', async () => {
    const clientId = await paused('Unida', '2026-09-23', '2026-10-12');
    const before = await history(clientId);
    const sale = await world.renew(clientId, '2026-09-28');
    await world.voidSale(sale);
    await expect(history(clientId)).resolves.toEqual({
      planEndsOn: before.planEndsOn,
      changes: [granted, cut],
    });
  });

  it('leaves out the sale that took it whole, and its void', async () => {
    const clientId = await paused('Entera', '2026-09-23', '2026-10-12');
    const sale = await world.renew(clientId, '2026-09-21');
    expect((await history(clientId)).changes).toEqual([granted]);
    await world.voidSale(sale);
    expect((await history(clientId)).changes).toEqual([granted]);
  });

  it('keeps a change of its days made before the sale', async () => {
    const clientId = await paused('Antes', '2026-09-24', '2026-10-10');
    const [pause] = await world.livePauses(clientId);
    await world.changePause(pause, '2026-09-23', '2026-10-12');
    const sale = await world.renew(clientId, '2026-09-28');
    await world.voidSale(sale);
    expect((await history(clientId)).changes).toEqual([
      'granted 2026-09-24 2026-10-10',
      'changed 2026-09-23 2026-10-12',
      cut,
    ]);
  });

  it('keeps a change of its days made after the void', async () => {
    const clientId = await paused('Después', '2026-09-23', '2026-10-12');
    const sale = await world.renew(clientId, '2026-09-28');
    await world.voidSale(sale);
    const [pause] = await world.livePauses(clientId);
    await world.changePause(pause, '2026-09-23', '2026-10-15');
    expect((await history(clientId)).changes).toEqual([
      granted,
      cut,
      'changed 2026-09-23 2026-10-15',
    ]);
  });

  it('keeps a change of its note alone', async () => {
    const clientId = await paused('Nota', '2026-09-23', '2026-10-12');
    const [pause] = await world.livePauses(clientId);
    await world.pauses(world.tick()).change(
      {
        id: pause.id,
        version: pause.version,
        ...dates('2026-09-23', '2026-10-12'),
        note: 'Reposo',
      },
      world.administrator,
    );
    expect((await history(clientId)).changes).toEqual([
      granted,
      'changed 2026-09-23 2026-10-12',
    ]);
  });
});
