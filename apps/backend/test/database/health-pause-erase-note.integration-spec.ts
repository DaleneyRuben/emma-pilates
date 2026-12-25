import {
  startCarriedPauseWorld,
  type CarriedPauseWorld,
} from './carried-pause-test-support';
import { at, pauseCodeOf } from './health-pause-test-support';

// Audit finding 4-20 (owner, 2026-12-24): the Administrator erases the note of
// a health pause, also once it is over. Its dates never change.
describe('erasing the note of a health pause', () => {
  let world: CarriedPauseWorld;

  beforeAll(async () => {
    world = await startCarriedPauseWorld();
  });
  afterAll(() => world?.stop());

  const note = 'Reposo después de una cirugía';

  const paused = async (name: string, startsOn: string, endsOn: string) => {
    const client = await world.newClient(name);
    await world.sell(client.clientId, '2026-09-01', '2026-11-29', 1);
    const { id } = await world.grant(client.clientId, startsOn, endsOn, {
      note,
    });
    return { client, id };
  };
  const erase = (id: string, by = world.administrator) =>
    world.pauses(at('2026-10-20')).eraseNote({ id }, by);
  const rows = (clientId: string) =>
    world.prisma.healthPause.findMany({
      where: { clientId },
      orderBy: { startsOn: 'asc' },
      select: { startsOn: true, endsOn: true, deletedAt: true, note: true },
    });

  it.each([
    ['ended', '2026-09-10', '2026-09-24'],
    ['removed', '2026-09-28', '2026-10-05'],
  ])('erases it from one %s, and nothing else', async (state, from, to) => {
    const { client, id } = await paused(`Nota ${state}`, from, to);
    if (state === 'removed')
      await world.pauses().end({ id, version: 1 }, world.administrator);
    const before = await rows(client.clientId);
    const plans = await world.plansOf(client.clientId);
    const notices = await world.noticesOf(client.accountId);
    expect(before).toMatchObject([{ note: state === 'removed' ? null : note }]);

    await expect(erase(id)).resolves.toEqual({ id });

    await expect(rows(client.clientId)).resolves.toEqual([
      { ...before[0], note: null },
    ]);
    await expect(world.plansOf(client.clientId)).resolves.toEqual(plans);
    await expect(world.noticesOf(client.accountId)).resolves.toEqual(notices);
    await expect(
      world
        .pauses(at('2026-10-20'))
        .list({ clientId: client.clientId }, world.administrator),
    ).resolves.toMatchObject({ pauses: [{ id, state, note: null }] });
  });

  it('leaves who did it on the audit, never the text, and once', async () => {
    const { id } = await paused('Auditada', '2026-09-10', '2026-09-24');
    const records = () =>
      world.prisma.auditRecord.findMany({
        where: { targetId: id, actionCode: 'plan_pause.changed' },
        select: { actorAccountId: true, metadata: true },
      });
    await erase(id);
    await erase(id);

    const found = await records();
    expect(found).toEqual([
      {
        actorAccountId: world.administrator.accountId,
        metadata: {
          subscriptionId: expect.any(String) as string,
          startsOn: '2026-09-10',
          endsOn: '2026-09-24',
        },
      },
    ]);
    expect(JSON.stringify(found)).not.toContain('Reposo');
  });

  it('erases every copy when a renewal split the pause', async () => {
    const { client } = await paused('Partida', '2026-09-23', '2026-10-12');
    await world.renew(client.clientId, '2026-09-28');
    await expect(rows(client.clientId)).resolves.toMatchObject([
      { note },
      { note },
    ]);
    const other = await world.grant(
      client.clientId,
      '2026-10-16',
      '2026-10-18',
      { note: 'Otra pausa' },
    );
    const [, rest] = await rows(client.clientId);
    const half = await world.prisma.healthPause.findFirstOrThrow({
      where: { clientId: client.clientId, startsOn: rest.startsOn },
      select: { id: true },
    });

    await erase(half.id);

    await expect(rows(client.clientId)).resolves.toMatchObject([
      { note: null },
      { note: null },
      { note: 'Otra pausa' },
    ]);
    await erase(other.id);
    await expect(rows(client.clientId)).resolves.toMatchObject([
      { note: null },
      { note: null },
      { note: null },
    ]);
  });

  // R18 (owner, 2026-12-24): taking a pause off erases its note too.
  it('goes with the pause that is taken off, with every copy of it', async () => {
    const { client } = await paused('Quitada', '2026-09-23', '2026-10-12');
    const sale = await world.renew(client.clientId, '2026-09-28');
    // Voided, the halves are one again and the other stays, removed.
    await world.voidSale(sale);
    const [{ id, version }] = await world.livePauses(client.clientId);
    await world
      .pauses(at('2026-09-22'))
      .end({ id, version }, world.administrator);
    await expect(rows(client.clientId)).resolves.toMatchObject([
      { note: null },
      { note: null },
    ]);
  });

  it('is not sent for a pause that went with its voided plan', async () => {
    const { client } = await paused('Anulada', '2026-09-28', '2026-10-05');
    const plan = await world.prisma.subscription.findFirstOrThrow({
      where: { clientId: client.clientId },
      select: { paymentId: true },
    });
    await world.voidSale(plan.paymentId!);
    await expect(
      world.pauses().list({ clientId: client.clientId }, world.administrator),
    ).resolves.toMatchObject({ pauses: [{ state: 'removed', note: null }] });
  });

  it('stays with the pause that is only ended', async () => {
    const { client } = await paused('Terminada', '2026-09-23', '2026-10-12');
    const [{ id, version }] = await world.livePauses(client.clientId);
    await world
      .pauses(at('2026-09-25'))
      .end({ id, version }, world.administrator);
    await expect(rows(client.clientId)).resolves.toMatchObject([{ note }]);
  });

  it('refuses a change on a form that still has the note', async () => {
    const { client, id } = await paused(
      'Formulario abierto',
      '2026-09-28',
      '2026-10-05',
    );
    await world.pauses().eraseNote({ id }, world.administrator);

    await expect(
      pauseCodeOf(
        world.changePause({ id, version: 1 }, '2026-09-28', '2026-10-06'),
      ),
    ).resolves.toBe('health_pause_changed');
    await expect(rows(client.clientId)).resolves.toMatchObject([
      { note: null },
    ]);
  });

  it('is for the Administrator alone, and for a pause that exists', async () => {
    const { client, id } = await paused(
      'Sin permiso',
      '2026-09-10',
      '2026-09-24',
    );
    await expect(pauseCodeOf(erase(id, world.coordinator))).resolves.toBe(
      'health_pause_access_denied',
    );
    await expect(pauseCodeOf(erase(id, world.assistant))).resolves.toBe(
      'health_pause_access_denied',
    );
    await expect(pauseCodeOf(erase(client.clientId))).resolves.toBe(
      'health_pause_not_found',
    );
    await expect(rows(client.clientId)).resolves.toMatchObject([{ note }]);
  });
});
