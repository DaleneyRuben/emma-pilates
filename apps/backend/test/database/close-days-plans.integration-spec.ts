import { randomUUID } from 'node:crypto';
import { openGuestPass } from '../../src/booking/payments/open-guest-pass';
import { createPrismaCourtesyAccess } from '../../src/booking/payments/prisma-courtesy-access';
import {
  startCloseDaysWorld,
  type CloseDaysWorld,
} from './close-days-test-support';
import { at, today } from './health-pause-test-support';
import { plan as eightClasses } from './payment-lifecycle-test-support';

// The studio closes from Monday 5 to Wednesday 7 October 2026.
const first = '2026-10-05';
const last = '2026-10-07';

describe('the days the plans gain when the studio closes', () => {
  let world: CloseDaysWorld;

  beforeAll(async () => {
    world = await startCloseDaysWorld();
  });
  afterEach(() => world.forgetClosures());
  afterAll(async () => {
    await world?.stop();
  });

  const clientWith = async (name: string, ...terms: [string, string][]) => {
    const client = await world.newClient(name);
    const plans = [];
    for (const [startsOn, endsOn] of terms) {
      plans.push(await world.sell(client.clientId, startsOn, endsOn));
    }
    return { ...client, plans };
  };

  it.each([
    ['runs through it', '2026-09-10', '2026-10-20', '2026-10-23'],
    ['ends inside it', '2026-09-10', '2026-10-06', '2026-10-09'],
    ['ends on its first day', '2026-09-10', '2026-10-05', '2026-10-08'],
    ['starts inside it', '2026-10-06', '2026-11-04', '2026-11-06'],
    ['ended before it', '2026-09-10', '2026-10-04', '2026-10-04'],
    ['starts after it', '2026-10-08', '2026-11-06', '2026-11-06'],
  ])('a plan that %s', async (name, startsOn, endsOn, expected) => {
    const { clientId } = await clientWith(name, [startsOn, endsOn]);
    await world.close(first, last);
    await expect(world.termsOf(clientId)).resolves.toEqual([
      `${startsOn} → ${expected}`,
    ]);
  });

  it('moves the next plan with it, and counts only the one that gains', async () => {
    const { clientId } = await clientWith(
      'Con renovación',
      ['2026-09-10', '2026-10-06'],
      ['2026-10-07', '2026-11-05'],
    );
    const before = await world
      .closures()
      .preview(world.closing(first, last), world.administrator);
    const result = await world.close(first, last);
    await expect(world.termsOf(clientId)).resolves.toEqual([
      '2026-09-10 → 2026-10-09',
      '2026-10-10 → 2026-11-08',
    ]);
    expect(result).toMatchObject({
      daysAdded: 3,
      plansGainingDays: before.plansGainingDays,
    });
  });

  it('leaves every plan as it is when no days are added', async () => {
    const { clientId } = await clientWith('Feriado', [
      '2026-09-10',
      '2026-10-20',
    ]);
    await expect(
      world.close(first, last, { reason: 'holiday', addsDays: false }),
    ).resolves.toMatchObject({ daysAdded: 0, plansGainingDays: 0 });
    await expect(world.termsOf(clientId)).resolves.toEqual([
      '2026-09-10 → 2026-10-20',
    ]);
  });

  it('gives a day two closures share only once', async () => {
    const { clientId } = await clientWith('Dos cierres', [
      '2026-09-10',
      '2026-10-20',
    ]);
    await world.close(first, last);
    await expect(
      world
        .closures()
        .preview(
          world.closing('2026-10-06', '2026-10-09'),
          world.administrator,
        ),
    ).resolves.toMatchObject({ closedDays: 4, daysToAdd: 2 });
    await expect(
      world.close('2026-10-06', '2026-10-09'),
    ).resolves.toMatchObject({ daysAdded: 2 });
    // Touching the two before.
    await world.close('2026-10-10', '2026-10-10');
    await expect(world.termsOf(clientId)).resolves.toEqual([
      '2026-09-10 → 2026-10-26',
    ]);
  });

  it('gives the days of a holiday later, once', async () => {
    const { clientId } = await clientWith('Cambio de idea', [
      '2026-09-10',
      '2026-10-20',
    ]);
    await world.close(first, last, { addsDays: false });
    await world.close(first, last);
    await expect(world.termsOf(clientId)).resolves.toEqual([
      '2026-09-10 → 2026-10-23',
    ]);
  });

  it('gives a plan sold after the announcement the closed days left', async () => {
    await world.close(first, last);
    const sellOn = async (name: string, day: string) => {
      const client = await world.newClient(name);
      await world.commands(at(day)).recordCashPayment(
        {
          clientId: client.clientId,
          planId: eightClasses.id,
          branchId: world.branchId,
        },
        world.administrator,
        randomUUID(),
      );
      const [term] = await world.termsOf(client.clientId);
      const plan = await world.prisma.subscription.findFirstOrThrow({
        where: { clientId: client.clientId },
        select: { studioClosureMoves: { select: { days: true } } },
      });
      return [term, plan.studioClosureMoves.map(({ days }) => days)];
    };
    const length = eightClasses.durationDays;
    const ends = (startsOn: string, extra: number) =>
      new Date(at(startsOn).getTime() + (length - 1 + extra) * 86_400_000)
        .toISOString()
        .slice(0, 10);
    await expect(sellOn('Antes', '2026-09-28')).resolves.toEqual([
      `2026-09-28 → ${ends('2026-09-28', 3)}`,
      [3],
    ]);
    await expect(sellOn('Durante', '2026-10-06')).resolves.toEqual([
      `2026-10-06 → ${ends('2026-10-06', 2)}`,
      [2],
    ]);
    await expect(sellOn('Después', '2026-10-08')).resolves.toEqual([
      `2026-10-08 → ${ends('2026-10-08', 0)}`,
      [],
    ]);
  });

  it('moves a transfer in review behind her plan', async () => {
    const client = await clientWith('En revisión', [
      '2026-09-10',
      '2026-10-06',
    ]);
    const confirm = await world.sendTransfer(client);
    await world.close(first, last);
    await expect(confirm(at('2026-09-22'))).resolves.toBe('2026-10-10');
    const length = eightClasses.durationDays;
    await expect(world.termsOf(client.clientId)).resolves.toEqual([
      '2026-09-10 → 2026-10-09',
      `2026-10-10 → ${new Date(at('2026-10-10').getTime() + (length - 1) * 86_400_000).toISOString().slice(0, 10)}`,
    ]);
  });

  it('keeps the day of a renewal that cuts a plan with no classes left', async () => {
    const client = await world.newClient('Sin clases');
    await world.sell(client.clientId, '2026-09-01', '2026-10-15', 0);
    const buyer = world.commands(today);
    const { id: purchaseIntentId } = await buyer.createPurchaseIntent(
      { planId: eightClasses.id, startsOn: '2026-09-25' },
      client,
      randomUUID(),
    );
    const receipt = await world.readyReceipt(client.accountId);
    await buyer.attachReceipt(
      { purchaseIntentId, imageAssetId: receipt.id },
      client,
      randomUUID(),
    );
    const { id: paymentId } = await buyer.submitTransfer(
      { purchaseIntentId },
      client,
      randomUUID(),
    );
    await world.close(first, last);
    await world
      .commands(at('2026-09-22'))
      .confirmTransfer({ paymentId }, world.administrator);
    const length = eightClasses.durationDays;
    await expect(world.termsOf(client.clientId)).resolves.toEqual([
      '2026-09-01 → 2026-09-24',
      `2026-09-25 → ${new Date(at('2026-09-25').getTime() + (length + 2) * 86_400_000).toISOString().slice(0, 10)}`,
    ]);
  });

  it('gives them to a guest and to free access too', async () => {
    const guest = await world.newClient('Invitada');
    const host = await clientWith('Anfitriona', ['2026-09-10', '2026-10-04']);
    await world.prisma.$transaction((transaction) =>
      openGuestPass(transaction, {
        hostClientId: host.clientId,
        friendClientId: guest.clientId,
        authorAccountId: world.administrator.accountId,
        now: today,
      }),
    );
    const courtesy = await world.newClient('Cortesía');
    await createPrismaCourtesyAccess(world.prisma, { now: () => today }).grant(
      {
        clientId: courtesy.clientId,
        endsOn: new Date('2026-10-20T00:00:00.000Z'),
      },
      world.administrator,
      randomUUID(),
    );
    await world.close(first, last);
    await expect(world.termsOf(guest.clientId)).resolves.toEqual([
      '2026-09-21 → 2026-10-23',
    ]);
    await expect(world.termsOf(courtesy.clientId)).resolves.toEqual([
      '2026-09-21 → 2026-10-23',
    ]);
    await expect(world.textsOf(guest.accountId)).resolves.toContain(
      'studio_closed: Cerramos del lun 5 oct al mié 7 oct. Por bloqueos. Tienes 3 días más para usar tu clase de invitada.',
    );
  });
});
