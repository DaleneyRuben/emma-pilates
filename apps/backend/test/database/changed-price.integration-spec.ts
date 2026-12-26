import { randomUUID } from 'node:crypto';
import { PaymentRuleError } from '../../src/booking/payments/payment-errors';
import { readCurrentStudioSettings } from '../../src/booking/studio-settings/prisma-studio-settings';
import {
  fixtures,
  now,
  plan,
  startPaymentWorld,
  type PaymentWorld,
} from './payment-lifecycle-test-support';

const listPrice = 56_000;
const founderPrice = 47_600;
const centro = fixtures.branches.find((branch) => branch.name === 'Centro')!;

// Presale: the price on her screen may be old by the time she pays. The sale
// carries the amount she saw, and one that no longer holds creates nothing.
describe('a sale at another price than the one shown', () => {
  let world: PaymentWorld;

  beforeAll(async () => {
    world = await startPaymentWorld();
  });

  afterAll(async () => {
    await world?.stop();
  });

  const founderPlaces = async (places: number) => {
    const author = await world.staffPrincipal('paola.mendoza@example.com');
    const current = await readCurrentStudioSettings(world.prisma);
    await world.prisma.studioSettingsVersion.create({
      data: {
        ...current,
        version: current.version + 1,
        founderPlaces: places,
        openingDate: new Date('2020-01-01'),
        createdByAccountId: author.accountId,
      },
    });
  };

  const refusalOf = async (work: Promise<unknown>) => {
    const error = await work.then(
      () => null,
      (reason: unknown) => reason,
    );
    expect(error).toBeInstanceOf(PaymentRuleError);
    const { code, status, extensions } = error as PaymentRuleError;
    return { code, status, ...extensions };
  };

  const salesOf = async (clientId: string) => ({
    intents: await world.prisma.purchaseIntent.count({ where: { clientId } }),
    payments: await world.prisma.payment.count({ where: { clientId } }),
    places: await world.prisma.founderMembership.count({ where: { clientId } }),
  });

  const nothing = { intents: 0, payments: 0, places: 0 };

  const cash = async (
    clientId: string,
    expectedAmountCentavos: number | undefined,
    key: string = randomUUID(),
  ) =>
    world.commands().recordCashPayment(
      {
        clientId,
        planId: plan.id,
        branchId: centro.id,
        ...(expectedAmountCentavos === undefined
          ? {}
          : { expectedAmountCentavos }),
      },
      await world.staffPrincipal('camila.rojas@example.com'),
      key,
    );

  const transfer = async (clientId: string, expectedAmountCentavos: number) => {
    const assistant = await world.staffPrincipal('camila.rojas@example.com');
    const receipt = await world.readyReceipt(assistant.accountId);
    return world.commands().recordFrontDeskTransfer(
      {
        clientId,
        planId: plan.id,
        branchId: centro.id,
        imageAssetId: receipt.id,
        expectedAmountCentavos,
      },
      assistant,
      randomUUID(),
    );
  };

  it('is refused in her app when the discounted places are gone, and creates nothing', async () => {
    await founderPlaces(0);
    const buyer = await world.newClient('Vio el descuento');
    const buy = (expectedAmountCentavos: number, key: string) =>
      world
        .commands()
        .createPurchaseIntent(
          { planId: plan.id, expectedAmountCentavos },
          buyer,
          key,
        );
    const key = randomUUID();

    await expect(refusalOf(buy(founderPrice, key))).resolves.toEqual({
      code: 'price_changed',
      status: 409,
      amountDueCentavos: listPrice,
      listPriceCentavos: listPrice,
      reason: 'founder_places_gone',
    });
    await expect(salesOf(buyer.clientId)).resolves.toEqual(nothing);

    // She accepts the new amount: the refused key is still hers to use.
    await expect(buy(listPrice, key)).resolves.toMatchObject({
      amountDueCentavos: listPrice,
    });
  });

  it('is refused at the desk in cash and by QR', async () => {
    await founderPlaces(0);
    const inCash = await world.newClient('Efectivo con precio viejo');
    const byQr = await world.newClient('QR con precio viejo');
    const refused = {
      code: 'price_changed',
      amountDueCentavos: listPrice,
      reason: 'founder_places_gone',
    };

    await expect(
      refusalOf(cash(inCash.clientId, founderPrice)),
    ).resolves.toMatchObject(refused);
    await expect(
      refusalOf(transfer(byQr.clientId, founderPrice)),
    ).resolves.toMatchObject(refused);
    await expect(salesOf(inCash.clientId)).resolves.toEqual(nothing);
    await expect(salesOf(byQr.clientId)).resolves.toEqual(nothing);
  });

  it('says the price was updated when the plan itself changed', async () => {
    await founderPlaces(0);
    const buyer = await world.newClient('Plan con otro precio');

    await expect(
      refusalOf(cash(buyer.clientId, 52_000)),
    ).resolves.toMatchObject({
      code: 'price_changed',
      amountDueCentavos: listPrice,
      reason: 'price_updated',
    });
  });

  // Idea 9's case: the list shows Bs 476 and the day she picked costs her the
  // discount.
  it('says the start date lost the discount of a renewal', async () => {
    await founderPlaces(40);
    const founder = await world.newClient('Renueva tarde');
    await cash(founder.clientId, founderPrice);
    await world.prisma.subscription.updateMany({
      where: { clientId: founder.clientId },
      data: {
        state: 'EXPIRED',
        expiredAt: now,
        startsOn: new Date('2026-08-15T00:00:00.000Z'),
        endsOn: new Date('2026-09-13T00:00:00.000Z'),
      },
    });

    await expect(
      refusalOf(
        world.commands().createPurchaseIntent(
          {
            planId: plan.id,
            startsOn: '2026-09-22',
            expectedAmountCentavos: founderPrice,
          },
          founder,
          randomUUID(),
        ),
      ),
    ).resolves.toMatchObject({
      code: 'price_changed',
      amountDueCentavos: listPrice,
      reason: 'founder_gap',
    });
    await expect(
      world.prisma.founderMembership.findFirstOrThrow({
        where: { clientId: founder.clientId },
      }),
    ).resolves.toMatchObject({ status: 'ACTIVE' });
  });

  it('keeps today’s behaviour for an app that sends no amount', async () => {
    await founderPlaces(0);
    const buyer = await world.newClient('App anterior');

    await expect(cash(buyer.clientId, undefined)).resolves.toMatchObject({
      amountDueCentavos: listPrice,
    });
  });

  // She sees the amount again before she transfers; reception has already
  // said one aloud, so the desk is asked either way.
  it('charges a lower price in her app without asking, and asks at the desk', async () => {
    await founderPlaces(40);
    const buyer = await world.newClient('Bajó el precio');
    const atDesk = await world.newClient('Bajó en recepción');

    await expect(
      refusalOf(cash(atDesk.clientId, listPrice)),
    ).resolves.toMatchObject({
      code: 'price_changed',
      amountDueCentavos: founderPrice,
      listPriceCentavos: listPrice,
      reason: 'price_updated',
    });
    await expect(salesOf(atDesk.clientId)).resolves.toEqual(nothing);
    await expect(
      world
        .commands()
        .createPurchaseIntent(
          { planId: plan.id, expectedAmountCentavos: listPrice },
          buyer,
          randomUUID(),
        ),
    ).resolves.toMatchObject({ amountDueCentavos: founderPrice });
  });

  it('answers a desk sale already recorded, whatever amount the retry carries', async () => {
    await founderPlaces(40);
    const buyer = await world.newClient('Respuesta perdida');
    const key = randomUUID();
    const first = await cash(buyer.clientId, founderPrice, key);

    await expect(cash(buyer.clientId, listPrice, key)).resolves.toMatchObject({
      id: first.id,
      amountDueCentavos: founderPrice,
    });
    await expect(salesOf(buyer.clientId)).resolves.toMatchObject({
      payments: 1,
    });
  });
});
