import {
  after,
  type ReturnedClassesWorld,
  startReturnedClassesWorld,
} from './returned-classes-test-support';

const wholeOld = '2026-09-01 → 2026-10-15';
// The void leaves the renewal ending the day before it was made.
const voided = '2026-09-25 → 2026-09-20';

describe('voiding a renewal that took a class given back', () => {
  let world: ReturnedClassesWorld;
  beforeAll(async () => {
    world = await startReturnedClassesWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });

  it('gives each class back where it was, with its days', async () => {
    const { client, old, paymentId } = await world.spentAndRenewed('Sin usar');
    await world.giveBase(old.id);
    await world.giveExtra(client, old.id, 'campaign');
    const given = await world.plansOf(client);
    await world.confirm(paymentId);
    await world.voidSale(paymentId);
    expect((await world.plansOf(client))[0]).toBe(`${wholeOld}, 1 + 1`);
    expect(given).toEqual([`${wholeOld}, 1 + 1`]);
    expect((await world.plansOf(client))[1]).toBe(`${voided}, 8 + 0`);
    await expect(
      world.prisma.auditRecord.findFirstOrThrow({
        where: { actionCode: 'subscription.classes_returned' },
      }),
    ).resolves.toMatchObject({
      targetId: old.id,
      correlationId: paymentId,
      actorAccountId: world.administrator.accountId,
      metadata: { classes: 2 },
    });
  });

  it('gives back part of a grant that was half used', async () => {
    const { client, old, paymentId } = await world.spentAndRenewed('A medias');
    await world.giveExtra(client, old.id, 'courtesy', 3);
    await world.bookOn(client, '2026-09-23');
    await world.confirm(paymentId);
    expect((await world.plansOf(client))[1]).toMatch(/8 \+ 2$/);
    await world.voidSale(paymentId);
    expect((await world.plansOf(client))[0]).toBe(`${wholeOld}, 0 + 2`);
  });

  it.each(['base', 'extra'] as const)(
    'keeps the class she had booked with it (%s), on the old plan again',
    async (source) => {
      const { client, old, paymentId } = await world.spentAndRenewed(source);
      if (source === 'base') await world.giveBase(old.id);
      else await world.giveExtra(client, old.id, 'campaign');
      const kept = await world.bookOn(client, '2026-09-26');
      await world.confirm(paymentId);
      const bought = await world.bookOn(client, '2026-09-27', after(5));
      await world.voidSale(paymentId);
      expect(await world.paidBy(kept.id, old.id)).toBe('BOOKED old');
      expect(await world.paidBy(bought.id, old.id)).toBe('CANCELLED new');
      expect((await world.plansOf(client))[0]).toBe(`${wholeOld}, 0 + 0`);

      await world.bookings(after(7)).cancel({ bookingId: kept.id }, client);
      expect((await world.plansOf(client))[0]).toBe(
        source === 'base' ? `${wholeOld}, 1 + 0` : `${wholeOld}, 0 + 1`,
      );
    },
  );

  it('keeps it too when she moved it to another hour', async () => {
    const { client, old, paymentId } = await world.spentAndRenewed('Movida');
    await world.giveBase(old.id);
    const first = await world.bookOn(client, '2026-09-26');
    await world.confirm(paymentId);
    // An hour before it: only a late class can be moved.
    const moved = await world.bookings(after(107)).reschedule(
      {
        bookingId: first.id,
        targetSessionId: (await world.session('2026-09-26')).id,
      },
      client,
    );
    await world.voidSale(paymentId, after(107.5));
    expect(await world.paidBy(moved.id, old.id)).toBe('BOOKED old');
    expect((await world.plansOf(client))[0]).toBe(`${wholeOld}, 0 + 0`);
  });

  it('gives back the class of a booking this void cancels', async () => {
    const { client, old, paymentId } = await world.spentAndRenewed('Todas');
    await world.giveBase(old.id);
    await world.confirm(paymentId);
    await world.prisma.subscription.update({
      where: { paymentId },
      data: { remainingClassAllowance: 0 },
    });
    const last = await world.bookOn(client, '2026-09-27', after(5));
    expect((await world.plansOf(client))[1]).toMatch(/0 \+ 0$/);
    await world.voidSale(paymentId);
    expect(await world.paidBy(last.id, old.id)).toBe('CANCELLED new');
    expect((await world.plansOf(client))[0]).toBe(`${wholeOld}, 1 + 0`);
  });

  it('gives nothing back once she took that class', async () => {
    const { client, old, paymentId } = await world.spentAndRenewed('Usada');
    await world.giveBase(old.id);
    await world.bookOn(client, '2026-09-25');
    await world.confirm(paymentId);
    await world.voidSale(paymentId, after(5 * 24));
    expect((await world.plansOf(client))[0]).toBe(`${wholeOld}, 0 + 0`);
  });

  it('undoes a renewal that started the day the old plan did', async () => {
    const { client, old, paymentId } = await world.spentAndRenewed(
      'Mismo día',
      {
        oldStartsOn: '2026-09-21',
        startsOn: '2026-09-21',
      },
    );
    await world.giveBase(old.id);
    const later = await world.bookOn(client, '2026-09-26');
    await world.giveExtra(client, old.id, 'campaign');
    await world.confirm(paymentId);
    expect(await world.plansOf(client)).toEqual([
      '2026-09-21 → 2026-10-15, 0 + 0',
      '2026-09-21 → 2026-10-20, 8 + 1',
    ]);
    expect(await world.paidBy(later.id, old.id)).toBe('BOOKED new');
    await world.voidSale(paymentId);
    expect((await world.plansOf(client))[0]).toBe(
      '2026-09-21 → 2026-10-15, 0 + 1',
    );
    expect(await world.paidBy(later.id, old.id)).toBe('BOOKED old');
  });

  // The database keeps one live gift for each Client.
  it('carries the welcome gift there and back, half used or whole', async () => {
    for (const classes of [1, 2]) {
      const { client, old, paymentId } = await world.spentAndRenewed('Regalo');
      await world.giveExtra(client, old.id, 'gift_new_client', classes);
      if (classes === 2) await world.bookOn(client, '2026-09-23');
      await world.confirm(paymentId);
      expect((await world.plansOf(client))[1]).toMatch(/8 \+ 1$/);
      await world.voidSale(paymentId);
      expect((await world.plansOf(client))[0]).toBe(`${wholeOld}, 0 + 1`);
    }
  });

  it('gives it back to a plan that is over when its end has passed', async () => {
    const { client, old, paymentId } = await world.spentAndRenewed('Pasada');
    await world.giveBase(old.id);
    await world.confirm(paymentId);
    // The 21st of October.
    await world.voidSale(paymentId, after(30 * 24));
    expect((await world.plansOf(client))[0]).toBe(`${wholeOld}, 1 + 0`);
  });

  // Its Guest Pass names the Plan that holds it, which later voids read.
  it('takes the pass of an invitation along, there and back', async () => {
    const { client, old, paymentId } =
      await world.spentAndRenewed('Anfitriona');
    const friend = await world.newClient('Amiga');
    const free = await world.sell(
      friend.clientId,
      '2026-09-01',
      '2026-09-10',
      0,
    );
    const pass = await world.prisma.guestPass.create({
      data: {
        hostClientId: client.clientId,
        friendClientId: friend.clientId,
        courtesySubscriptionId: free.id,
        rewardOwed: false,
        rewardedAt: after(2),
        rewardSubscriptionId: old.id,
        createdAt: after(1),
      },
      select: { id: true },
    });
    await world.giveExtra(client, old.id, 'invite_converted');
    await world.confirm(paymentId);
    const next = await world.prisma.subscription.findFirstOrThrow({
      where: { paymentId },
    });
    const holder = async () =>
      (
        await world.prisma.guestPass.findUniqueOrThrow({
          where: { id: pass.id },
        })
      ).rewardSubscriptionId;
    expect(await holder()).toBe(next.id);
    await world.voidSale(paymentId);
    expect(await holder()).toBe(old.id);
    expect((await world.plansOf(client))[0]).toBe(`${wholeOld}, 0 + 1`);
  });
});
