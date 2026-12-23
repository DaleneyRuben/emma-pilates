import { randomUUID } from 'node:crypto';
import { priceFounderPlanList } from '../../src/booking/payments/founder-plan-quote';
import { PaymentRuleError } from '../../src/booking/payments/payment-errors';
import { createPurchaseIntentExpiryJob } from '../../src/booking/payments/purchase-intent-expiry-job';
import { createQrHolds } from '../../src/booking/payments/qr-hold/qr-hold';
import {
  codeOf,
  fixtures,
  now,
  plan,
  startPaymentWorld,
  type PaymentWorld,
} from './payment-lifecycle-test-support';

const minute = 60 * 1_000;
const after = (minutes: number) => new Date(now.getTime() + minutes * minute);
const listPrice = 56_000;
const founderPrice = 47_600;
const centro = fixtures.branches.find((branch) => branch.name === 'Centro')!;

// Owner, 2026-12-23: once reception shows the QR, the Client pays what she
// saw. Her discounted place is hers for 15 minutes.
describe('the place held while the studio QR is on screen', () => {
  let world: PaymentWorld;

  beforeAll(async () => {
    world = await startPaymentWorld();
  });

  afterAll(async () => {
    await world?.stop();
  });

  beforeEach(async () => {
    await world.prisma.founderMembership.updateMany({
      where: { deletedAt: null },
      data: { deletedAt: now },
    });
    await world.setFounderPlaces(1);
  });

  const assistant = () => world.staffPrincipal('camila.rojas@example.com');

  const show = async (
    clientId: string,
    at: Date = now,
    expectedAmountCentavos = founderPrice,
  ) =>
    createQrHolds(world.prisma, { now: () => at }).show(
      {
        clientId,
        planId: plan.id,
        expectedAmountCentavos,
      },
      await assistant(),
    );

  const release = async (clientId: string) =>
    createQrHolds(world.prisma, { now: () => now }).release(
      { clientId },
      await assistant(),
    );

  const transfer = async (
    clientId: string,
    at: Date,
    expectedAmountCentavos = founderPrice,
  ) => {
    const seller = await assistant();
    const receipt = await world.readyReceipt(seller.accountId);
    return world.commands(at).recordFrontDeskTransfer(
      {
        clientId,
        planId: plan.id,
        branchId: centro.id,
        imageAssetId: receipt.id,
        expectedAmountCentavos,
      },
      seller,
      randomUUID(),
    );
  };

  const buyInApp = async (name: string, at: Date) => {
    const other = await world.newClient(name);
    return world
      .commands(at)
      .createPurchaseIntent({ planId: plan.id }, other, randomUUID());
  };

  const placesTaken = () =>
    world.prisma.founderMembership.count({
      where: { deletedAt: null, status: { in: ['ACTIVE', 'RESERVED'] } },
    });

  const quoted = async (clientId: string, at: Date) => {
    const [first] = await priceFounderPlanList(
      world.prisma,
      clientId,
      [{ classAllowance: 8, priceCentavos: listPrice }],
      at,
    );
    return first.priceCentavos;
  };

  it('keeps her price while someone else asks for the last place', async () => {
    const paula = await world.newClient('Paula en recepción');

    await expect(show(paula.clientId)).resolves.toEqual({
      amountDueCentavos: founderPrice,
      heldUntil: after(15),
    });
    await expect(buyInApp('Otra compradora', after(5))).resolves.toMatchObject({
      amountDueCentavos: listPrice,
    });
    await expect(transfer(paula.clientId, after(14))).resolves.toMatchObject({
      state: 'pending',
      amountDueCentavos: founderPrice,
    });
    await expect(placesTaken()).resolves.toBe(1);
  });

  it('takes one place however many times the QR is shown, and lasts no longer', async () => {
    const paula = await world.newClient('Mira el QR dos veces');
    await show(paula.clientId);

    await expect(show(paula.clientId, after(10))).resolves.toEqual({
      amountDueCentavos: founderPrice,
      heldUntil: after(15),
    });
    await expect(placesTaken()).resolves.toBe(1);
  });

  it('frees the place after 15 minutes, and refuses her old price once it is sold', async () => {
    const paula = await world.newClient('Se pasó el tiempo');
    const other = await world.newClient('Mira la lista');
    await show(paula.clientId);

    await expect(quoted(other.clientId, after(14))).resolves.toBe(listPrice);
    await expect(quoted(other.clientId, after(15))).resolves.toBe(founderPrice);
    await expect(buyInApp('Llega después', after(15))).resolves.toMatchObject({
      amountDueCentavos: founderPrice,
    });

    await expect(quoted(paula.clientId, after(16))).resolves.toBe(listPrice);
    const refused = await transfer(paula.clientId, after(16)).catch(
      (error: unknown) => error,
    );
    expect(refused).toBeInstanceOf(PaymentRuleError);
    expect(refused).toMatchObject({
      code: 'price_changed',
      extensions: {
        amountDueCentavos: listPrice,
        reason: 'founder_places_gone',
      },
    });
    await expect(placesTaken()).resolves.toBe(1);
  });

  it('still charges her price after 15 minutes while the place is free', async () => {
    const paula = await world.newClient('Tarda y nadie compra');
    await show(paula.clientId);

    await expect(transfer(paula.clientId, after(40))).resolves.toMatchObject({
      amountDueCentavos: founderPrice,
    });
    await expect(placesTaken()).resolves.toBe(1);
  });

  it('frees the place when reception turns back, and never one that was sold', async () => {
    const paula = await world.newClient('Se arrepiente');
    await show(paula.clientId);
    await release(paula.clientId);
    await expect(placesTaken()).resolves.toBe(0);

    await show(paula.clientId);
    await transfer(paula.clientId, after(1));
    await release(paula.clientId);
    await expect(placesTaken()).resolves.toBe(1);
  });

  it('starts its own 15 minutes on the place of a purchase that ran out', async () => {
    const paula = await world.newClient('Dejó vencer su compra');
    const intent = await world
      .commands(now)
      .createPurchaseIntent({ planId: plan.id }, paula, randomUUID());
    const late = after(24 * 60 + 2);

    // Its deadline passed and the job that closes it has not run yet.
    await expect(show(paula.clientId, late)).resolves.toEqual({
      amountDueCentavos: founderPrice,
      heldUntil: new Date(late.getTime() + 15 * minute),
    });
    await createPurchaseIntentExpiryJob(
      world.prisma,
      () => new Date(late.getTime() + minute),
      () => Promise.resolve(),
    ).execute();
    await expect(
      world.prisma.purchaseIntent.findUniqueOrThrow({
        where: { id: intent.id },
        select: { state: true },
      }),
    ).resolves.toEqual({ state: 'EXPIRED' });
    await expect(placesTaken()).resolves.toBe(1);
  });

  it('never lowers the 40 places with holds that ran out, only skips their numbers', async () => {
    await world.setFounderPlaces(3);
    for (const name of ['Se fue una', 'Se fue dos', 'Se fue tres']) {
      const gone = await world.newClient(name);
      await show(gone.clientId);
    }

    const sold: number[] = [];
    for (const name of ['Compra una', 'Compra dos', 'Compra tres', 'Tarde']) {
      const { amountDueCentavos } = await buyInApp(name, after(15));
      sold.push(amountDueCentavos);
    }
    expect(sold).toEqual([founderPrice, founderPrice, founderPrice, listPrice]);
    await expect(placesTaken()).resolves.toBe(3);
  });

  it('becomes the place of a cash sale', async () => {
    const paula = await world.newClient('Al final en efectivo');
    await show(paula.clientId);

    await expect(
      world.commands(after(3)).recordCashPayment(
        {
          clientId: paula.clientId,
          planId: plan.id,
          branchId: centro.id,
          expectedAmountCentavos: founderPrice,
        },
        await assistant(),
        randomUUID(),
      ),
    ).resolves.toMatchObject({ amountDueCentavos: founderPrice });
    await expect(
      world.prisma.founderMembership.findFirstOrThrow({
        where: { clientId: paula.clientId, deletedAt: null },
      }),
    ).resolves.toMatchObject({ status: 'ACTIVE' });
  });

  it('is never the place of a single class bought meanwhile, in cash or in her app', async () => {
    await world.setFounderPlaces(2);
    const single = await world.prisma.plan.create({
      data: {
        name: 'Clase suelta de prueba',
        durationDays: 30,
        classAllowance: 1,
        priceCentavos: 8_000,
        displayOrder: 9,
      },
    });
    const inCash = await world.newClient('Suelta en efectivo');
    const inApp = await world.newClient('Suelta en su app');
    await show(inCash.clientId);
    await show(inApp.clientId);

    await world
      .commands(after(3))
      .recordCashPayment(
        { clientId: inCash.clientId, planId: single.id, branchId: centro.id },
        await assistant(),
        randomUUID(),
      );
    const intent = await world
      .commands(after(3))
      .createPurchaseIntent({ planId: single.id }, inApp, randomUUID());
    const receipt = await world.readyReceipt(inApp.accountId);
    await world
      .commands(after(4))
      .attachReceipt(
        { purchaseIntentId: intent.id, imageAssetId: receipt.id },
        inApp,
        randomUUID(),
      );
    const payment = await world
      .commands(after(5))
      .submitTransfer({ purchaseIntentId: intent.id }, inApp, randomUUID());
    await world
      .commands(after(6))
      .confirmTransfer(
        { paymentId: payment.id },
        await world.staffPrincipal('paola.mendoza@example.com'),
      );

    await expect(
      world.prisma.founderMembership.count({
        where: { status: 'ACTIVE', deletedAt: null },
      }),
    ).resolves.toBe(0);
    // Both holds end by themselves, so the two places are free again.
    await expect(buyInApp('Compra una', after(16))).resolves.toMatchObject({
      amountDueCentavos: founderPrice,
    });
    await expect(buyInApp('Compra dos', after(16))).resolves.toMatchObject({
      amountDueCentavos: founderPrice,
    });
  });

  it('gives the last place to one of two QR shown at once', async () => {
    const clients = await Promise.all(
      ['Primera', 'Segunda', 'Tercera'].map((name) => world.newClient(name)),
    );

    const results = await Promise.all(
      clients.map(({ clientId }) => codeOf(show(clientId))),
    );

    expect(results.sort()).toEqual([
      'price_changed',
      'price_changed',
      'resolved',
    ]);
    await expect(placesTaken()).resolves.toBe(1);
  });

  it('holds nothing at the list price, nor for a sale that cannot be made', async () => {
    await world.setFounderPlaces(0);
    const paula = await world.newClient('Sin descuento');
    await expect(show(paula.clientId, now, listPrice)).resolves.toEqual({
      amountDueCentavos: listPrice,
      heldUntil: null,
    });
    await expect(placesTaken()).resolves.toBe(0);

    await transfer(paula.clientId, now, listPrice);
    await expect(codeOf(show(paula.clientId, now, listPrice))).resolves.toBe(
      'payment_pending_exists',
    );
  });
});
