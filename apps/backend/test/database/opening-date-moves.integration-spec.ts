import { randomUUID } from 'node:crypto';
import { createFounderMembershipJob } from '../../src/booking/payments/founder-membership-job';
import {
  createPrismaStudioSettings,
  readCurrentStudioSettings,
} from '../../src/booking/studio-settings/prisma-studio-settings';
import {
  fixtures,
  plan,
  startPaymentWorld,
  type PaymentWorld,
} from './payment-lifecycle-test-support';

const at = (day: string) => new Date(`${day}T15:00:00.000Z`);
const civil = (date: Date) => date.toISOString().slice(0, 10);
const plusDays = (day: string, days: number) =>
  civil(new Date(Date.parse(`${day}T00:00:00.000Z`) + days * 86_400_000));
const opening = '2026-10-12';
const later = '2026-10-19';
const centro = fixtures.branches.find((branch) => branch.name === 'Centro')!;

// Owner, 2026-12-23 (booking ADR-0018): what was sold for a day before the
// new Opening Date starts that day, whole.
describe('moving the Opening Date with Plans already sold', () => {
  let world: PaymentWorld;

  beforeEach(async () => {
    world = await startPaymentWorld();
    await setOpening(opening, '2026-09-21');
  });
  afterEach(async () => {
    await world?.stop();
  });

  const administrator = () => world.staffPrincipal('paola.mendoza@example.com');
  const setOpening = async (
    openingDate: string | null,
    day: string,
    expectedVersion?: number,
  ) => {
    const current = await readCurrentStudioSettings(world.prisma);
    return createPrismaStudioSettings(world.prisma, {
      now: () => at(day),
    }).update(
      {
        expectedVersion: expectedVersion ?? current.version,
        values: {
          minimumBookings: current.minimumBookings,
          taxRatePercent: current.taxRatePercent,
          renewalTargetMonths1To6Percent:
            current.renewalTargetMonths1To6Percent,
          renewalTargetMonths7To12Percent:
            current.renewalTargetMonths7To12Percent,
          renewalTargetFromMonth13Percent:
            current.renewalTargetFromMonth13Percent,
          openingDate,
        },
      },
      await administrator(),
    );
  };
  const preview = async (openingDate: string, day: string) =>
    createPrismaStudioSettings(world.prisma, {
      now: () => at(day),
    }).openingMoves(openingDate, await administrator());
  const cash = async (name: string, startsOn = opening, day = '2026-09-22') => {
    const buyer = await world.newClient(name);
    const sale = await world.commands(at(day)).recordCashPayment(
      {
        clientId: buyer.clientId,
        planId: plan.id,
        branchId: centro.id,
        startsOn,
      },
      await world.staffPrincipal('camila.rojas@example.com'),
      randomUUID(),
    );
    return { ...buyer, paymentId: sale.id };
  };
  const termOf = async (clientId: string) => {
    const row = await world.prisma.subscription.findFirstOrThrow({
      where: { clientId },
      orderBy: { startsOn: 'desc' },
    });
    return [civil(row.startsOn), civil(row.endsOn)];
  };
  const founderStatus = async (clientId: string) =>
    (
      await world.prisma.founderMembership.findFirstOrThrow({
        where: { clientId },
      })
    ).status;
  const moves = () =>
    world.prisma.auditRecord.findMany({
      where: { actionCode: 'studio_settings.sale_start_moved' },
      select: {
        actorAccountId: true,
        targetType: true,
        targetId: true,
        metadata: true,
      },
    });
  const whole = (start: string) => [
    start,
    plusDays(start, plan.durationDays - 1),
  ];

  it('moves a sold Plan to the new day with all its days, and says who, from and to', async () => {
    const paula = await cash('Paula');

    // Said before it is saved; the day it already has moves nothing.
    await expect(preview(later, '2026-09-25')).resolves.toEqual({ plans: 1 });
    await expect(preview(opening, '2026-09-25')).resolves.toEqual({ plans: 0 });
    await setOpening(later, '2026-09-25');

    await expect(termOf(paula.clientId)).resolves.toEqual(whole(later));
    const subscription = await world.prisma.subscription.findFirstOrThrow({
      where: { clientId: paula.clientId },
    });
    await expect(moves()).resolves.toEqual([
      {
        actorAccountId: (await administrator()).accountId,
        targetType: 'subscription',
        targetId: subscription.id,
        metadata: {
          clientId: paula.clientId,
          previousStartsOn: opening,
          startsOn: later,
        },
      },
    ]);
    await expect(
      world.commands(at('2026-09-25')).readCurrentPayment(paula),
    ).resolves.toMatchObject({ startsOn: later });
  });

  it('leaves a later start, an earlier opening and no opening alone', async () => {
    const chosen = await cash('Eligió otro día', '2026-10-20');
    const paula = await cash('Paula');

    await setOpening(later, '2026-09-25');
    await expect(termOf(chosen.clientId)).resolves.toEqual(whole('2026-10-20'));

    await setOpening('2026-10-05', '2026-09-26');
    await setOpening(null, '2026-09-27');
    await expect(termOf(paula.clientId)).resolves.toEqual(whole(later));
    await expect(termOf(chosen.clientId)).resolves.toEqual(whole('2026-10-20'));
    await expect(moves()).resolves.toHaveLength(1);
  });

  it('moves what is still to pay or to review, which keeps that day when it is confirmed', async () => {
    const open = await world.newClient('Por pagar');
    const sent = await world.newClient('En revisión');
    const intentOf = (buyer: typeof open) =>
      world
        .commands(at('2026-09-24'))
        .createPurchaseIntent(
          { planId: plan.id, startsOn: opening },
          buyer,
          randomUUID(),
        );
    await intentOf(open);
    const intent = await intentOf(sent);
    const receipt = await world.readyReceipt(sent.accountId);
    await world
      .commands(at('2026-09-24'))
      .attachReceipt(
        { purchaseIntentId: intent.id, imageAssetId: receipt.id },
        sent,
        randomUUID(),
      );
    const payment = await world
      .commands(at('2026-09-24'))
      .submitTransfer({ purchaseIntentId: intent.id }, sent, randomUUID());

    // The purchase nobody paid yet is not a Plan sold.
    await expect(preview(later, '2026-09-24')).resolves.toEqual({ plans: 1 });
    await setOpening(later, '2026-09-24');
    // Changing another rule, or an earlier opening, moves neither again.
    await setOpening('2026-10-14', '2026-09-24');

    const commands = world.commands(at('2026-09-24'));
    await expect(commands.readOpenPurchaseIntent(open)).resolves.toMatchObject({
      startsOn: later,
    });
    await expect(commands.readCurrentPayment(sent)).resolves.toMatchObject({
      startsOn: later,
    });
    expect((await moves()).map(({ targetType }) => targetType).sort()).toEqual([
      'payment',
      'purchase_intent',
    ]);
    await commands.confirmTransfer(
      { paymentId: payment.id },
      await administrator(),
    );
    await expect(termOf(sent.clientId)).resolves.toEqual(whole(later));
  });

  it('counts the day of the opening itself as not opened yet when it is postponed', async () => {
    const paula = await cash('Paula');

    await setOpening(later, opening);

    await expect(termOf(paula.clientId)).resolves.toEqual(whole(later));
  });

  // The studio postpones on the very day: her first Plan moves onto the days
  // she bought the next one for.
  it('keeps her next Plan, sold or in review, after the one that moves', async () => {
    const both = await cash('Dos planes');
    const next = await world.commands(at(opening)).recordCashPayment(
      {
        clientId: both.clientId,
        planId: plan.id,
        branchId: centro.id,
        startsOn: '2026-11-11',
      },
      await world.staffPrincipal('camila.rojas@example.com'),
      randomUUID(),
    );
    const inReview = await cash('En revisión');
    const intent = await world
      .commands(at(opening))
      .createPurchaseIntent(
        { planId: plan.id, startsOn: '2026-11-11' },
        inReview,
        randomUUID(),
      );
    const receipt = await world.readyReceipt(inReview.accountId);
    await world
      .commands(at(opening))
      .attachReceipt(
        { purchaseIntentId: intent.id, imageAssetId: receipt.id },
        inReview,
        randomUUID(),
      );
    const payment = await world
      .commands(at(opening))
      .submitTransfer({ purchaseIntentId: intent.id }, inReview, randomUUID());

    // Far enough for the two Plans to start before it.
    const far = '2026-11-20';
    await setOpening(far, opening);
    expect(
      (await moves()).find(({ targetType }) => targetType === 'payment')
        ?.metadata,
    ).toEqual({
      clientId: inReview.clientId,
      previousStartsOn: '2026-11-11',
      startsOn: plusDays(far, plan.durationDays),
    });

    const terms = await world.prisma.subscription.findMany({
      where: { clientId: both.clientId },
      orderBy: { startsOn: 'asc' },
      select: { startsOn: true, endsOn: true, paymentId: true },
    });
    expect(terms.map((term) => civil(term.startsOn))).toEqual([
      far,
      plusDays(far, plan.durationDays),
    ]);
    expect(terms[1].paymentId).toBe(next.id);

    // One Plan ahead at a time: it waits for her first one to run.
    await expect(
      world
        .commands(at(opening))
        .confirmTransfer({ paymentId: payment.id }, await administrator()),
    ).rejects.toMatchObject({ code: 'payment_confirmation_conflict' });
    await world
      .commands(at(far))
      .confirmTransfer({ paymentId: payment.id }, await administrator());
    await expect(termOf(inReview.clientId)).resolves.toEqual(
      whole(plusDays(far, plan.durationDays)),
    );
  });

  // The studio's day had passed: her Plan runs, her renewal is in review, and
  // the opening set then is more than four weeks after that Plan ends.
  it('confirms a renewal the opening moved far, and she stays a founder', async () => {
    await setOpening('2026-09-20', '2026-09-21');
    const day = '2026-09-22';
    const buyer = await cash('Con renovación', day);
    await expect(founderStatus(buyer.clientId)).resolves.toBe('ACTIVE');
    const renewal = plusDays(day, plan.durationDays);
    const intent = await world
      .commands(at(day))
      .createPurchaseIntent(
        { planId: plan.id, startsOn: renewal },
        buyer,
        randomUUID(),
      );
    const receipt = await world.readyReceipt(buyer.accountId);
    await world
      .commands(at(day))
      .attachReceipt(
        { purchaseIntentId: intent.id, imageAssetId: receipt.id },
        buyer,
        randomUUID(),
      );
    const payment = await world
      .commands(at(day))
      .submitTransfer({ purchaseIntentId: intent.id }, buyer, randomUUID());
    const far = '2027-03-01';
    await setOpening(far, '2026-09-23');

    await world
      .commands(at('2026-09-24'))
      .confirmTransfer({ paymentId: payment.id }, await administrator());

    await expect(termOf(buyer.clientId)).resolves.toEqual(whole(far));
    await expect(founderStatus(buyer.clientId)).resolves.toBe('ACTIVE');
    // Nor does the night's pass take it, weeks after her first Plan ended.
    await createFounderMembershipJob(world.prisma, () =>
      at('2026-12-15'),
    ).execute();
    await expect(founderStatus(buyer.clientId)).resolves.toBe('ACTIVE');
  });

  it('leaves a Plan already running, free access and a voided sale alone', async () => {
    await setOpening('2026-09-20', '2026-09-21');
    const running = await cash('En curso', '2026-09-22');
    const voided = await cash('Anulada', '2026-10-01');
    await world.prisma.subscription.updateMany({
      where: { clientId: voided.clientId },
      data: { endedByVoid: true },
    });
    const free = await cash('Cortesía', '2026-10-01');
    await world.prisma.$executeRaw`
      UPDATE booking.subscriptions SET payment_id = NULL
       WHERE client_id = ${free.clientId}::uuid`;

    await setOpening(later, '2026-09-25');

    await expect(termOf(running.clientId)).resolves.toEqual(
      whole('2026-09-22'),
    );
    await expect(termOf(voided.clientId)).resolves.toEqual(whole('2026-10-01'));
    await expect(termOf(free.clientId)).resolves.toEqual(whole('2026-10-01'));
    await expect(moves()).resolves.toHaveLength(0);
  });

  it('moves once when two administrators save together', async () => {
    const paula = await cash('Paula');
    const { version } = await readCurrentStudioSettings(world.prisma);

    const outcomes = await Promise.all(
      [later, later].map((day) =>
        setOpening(day, '2026-09-25', version).then(
          () => 'saved',
          (error: { code?: string }) => error.code,
        ),
      ),
    );

    expect(outcomes.sort()).toEqual([
      'saved',
      'studio_settings_version_conflict',
    ]);
    await expect(termOf(paula.clientId)).resolves.toEqual(whole(later));
    await expect(moves()).resolves.toHaveLength(1);
  });

  it('never leaves behind a sale made at the same moment', async () => {
    for (let round = 0; round < 5; round += 1) {
      const target = plusDays(later, round);
      const [sold] = await Promise.all([
        cash(`A la vez ${round}`, opening, '2026-09-25'),
        setOpening(target, '2026-09-25'),
      ]);
      expect((await termOf(sold.clientId))[0]).toBe(target);
    }
  });

  it('moves a full presale in one save', async () => {
    const buyers = [];
    for (let index = 0; index < 60; index += 1)
      buyers.push(await cash(`Compradora ${index}`));

    await setOpening(later, '2026-09-25');

    for (const { clientId } of buyers)
      await expect(termOf(clientId)).resolves.toEqual(whole(later));
    await expect(moves()).resolves.toHaveLength(60);
  });
});
