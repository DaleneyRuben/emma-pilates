import { randomUUID } from 'node:crypto';
import { createQrHolds } from '../../src/booking/payments/qr-hold/qr-hold';
import { createPrismaUnfinishedPurchases } from '../../src/booking/payments/unfinished-purchases/prisma-unfinished-purchases';
import {
  createPrismaStudioSettings,
  readCurrentStudioSettings,
} from '../../src/booking/studio-settings/prisma-studio-settings';
import { runInStoreReviewScope } from '../../src/database/store-review-scope';
import {
  codeOf,
  fixtures,
  now,
  plan,
  startPaymentWorld,
  type PaymentWorld,
} from './payment-lifecycle-test-support';

const centro = fixtures.branches.find((branch) => branch.name === 'Centro')!;
const refusal = 'opening_date_not_set';

// Owner, 2026-12-26: while the studio has no Opening Date and never opened,
// nobody buys a Plan, neither in the app nor at the desk.
describe('selling Plans without an Opening Date', () => {
  let world: PaymentWorld;

  beforeEach(async () => {
    world = await startPaymentWorld();
  });
  afterEach(async () => {
    await world?.stop();
  });

  const administrator = () => world.staffPrincipal('paola.mendoza@example.com');
  const assistant = () => world.staffPrincipal('camila.rojas@example.com');
  const setOpening = async (openingDate: string | null) => {
    const current = await readCurrentStudioSettings(world.prisma);
    await world.prisma.studioSettingsVersion.create({
      data: {
        ...current,
        version: current.version + 1,
        openingDate: openingDate === null ? null : new Date(openingDate),
        createdByAccountId: (await administrator()).accountId,
        createdAt: now,
      },
    });
  };
  const buy = (client: Awaited<ReturnType<PaymentWorld['newClient']>>) =>
    world
      .commands()
      .createPurchaseIntent({ planId: plan.id }, client, randomUUID());
  const attach = async (
    client: Awaited<ReturnType<PaymentWorld['newClient']>>,
    purchaseIntentId: string,
  ) => {
    const receipt = await world.readyReceipt(client.accountId);
    return world
      .commands()
      .attachReceipt(
        { purchaseIntentId, imageAssetId: receipt.id },
        client,
        randomUUID(),
      );
  };
  const submit = (
    client: Awaited<ReturnType<PaymentWorld['newClient']>>,
    purchaseIntentId: string,
  ) =>
    world.commands().submitTransfer({ purchaseIntentId }, client, randomUUID());

  const startOf = async (clientId: string) => {
    const { startsOn } = await world.prisma.subscription.findFirstOrThrow({
      where: { clientId },
    });
    return startsOn.toISOString().slice(0, 10);
  };

  it('refuses to start a purchase in the app, or to change it to another Plan', async () => {
    const started = await world.newClient('Empezó');
    const late = await world.newClient('Sin empezar');
    const intent = await buy(started);
    await setOpening(null);

    await expect(codeOf(buy(late))).resolves.toBe(refusal);
    await createPrismaUnfinishedPurchases(world.prisma, {
      now: () => now,
    }).closeOwn(intent.id, started);
    await expect(codeOf(buy(started))).resolves.toBe(refusal);
  });

  // Owner, 2026-12-26: she may have paid already.
  it('finishes a purchase started before the date was taken away', async () => {
    await setOpening('2026-10-05');
    const started = await world.newClient('Empezó');
    const intent = await buy(started);
    await setOpening(null);

    await attach(started, intent.id);
    const payment = await submit(started, intent.id);
    expect(payment.state).toBe('pending');
    await world
      .commands()
      .confirmTransfer({ paymentId: payment.id }, await administrator());

    // The day it was sold for, which was the Opening Date.
    await expect(startOf(started.clientId)).resolves.toBe('2026-10-05');
  });

  it('starts it the day it is confirmed when its own has passed', async () => {
    await setOpening('2026-10-05');
    const started = await world.newClient('Empezó');
    const intent = await buy(started);
    await setOpening(null);
    await attach(started, intent.id);
    const payment = await submit(started, intent.id);

    await world
      .commands(new Date('2026-10-08T15:00:00.000Z'))
      .confirmTransfer({ paymentId: payment.id }, await administrator());

    await expect(startOf(started.clientId)).resolves.toBe('2026-10-08');
  });

  it('takes no receipt once that purchase expired', async () => {
    await setOpening('2026-10-05');
    const started = await world.newClient('Empezó');
    const intent = await buy(started);
    await setOpening(null);
    const receipt = await world.readyReceipt(started.accountId);

    await expect(
      codeOf(
        world
          .commands(new Date(intent.expiresAt))
          .attachReceipt(
            { purchaseIntentId: intent.id, imageAssetId: receipt.id },
            started,
            randomUUID(),
          ),
      ),
    ).resolves.toBe('purchase_intent_expired');
  });

  it('refuses a sale at the desk in cash, by QR and by transfer', async () => {
    await setOpening(null);
    const { clientId } = await world.newClient('Mostrador');
    const seller = await assistant();
    const receipt = await world.readyReceipt(seller.accountId);
    const sale = { clientId, planId: plan.id, branchId: centro.id };

    await expect(
      codeOf(world.commands().recordCashPayment(sale, seller, randomUUID())),
    ).resolves.toBe(refusal);
    await expect(
      codeOf(
        createQrHolds(world.prisma, { now: () => now }).show(
          {
            clientId,
            planId: plan.id,
            expectedAmountCentavos: plan.priceCentavos,
          },
          seller,
        ),
      ),
    ).resolves.toBe(refusal);
    await expect(
      codeOf(
        world
          .commands()
          .recordFrontDeskTransfer(
            { ...sale, imageAssetId: receipt.id },
            seller,
            randomUUID(),
          ),
      ),
    ).resolves.toBe(refusal);
  });

  it('still decides on a payment already sent', async () => {
    const confirmed = await world.newClient('Enviado');
    const rejected = await world.newClient('Rechazado');
    const payments: string[] = [];
    for (const client of [confirmed, rejected]) {
      const intent = await buy(client);
      await attach(client, intent.id);
      payments.push((await submit(client, intent.id)).id);
    }
    await setOpening(null);

    await expect(
      codeOf(
        world
          .commands()
          .confirmTransfer({ paymentId: payments[0] }, await administrator()),
      ),
    ).resolves.toBe('resolved');
    await expect(
      codeOf(
        world
          .commands()
          .rejectTransfer(
            { paymentId: payments[1], reason: 'No se lee.' },
            await administrator(),
          ),
      ),
    ).resolves.toBe('resolved');
  });

  it('sells again with a date ahead, and never stops once it opened', async () => {
    await setOpening('2026-10-05');
    await expect(codeOf(buy(await world.newClient('Preventa')))).resolves.toBe(
      'resolved',
    );
    // That day came, and then the date was taken away.
    await setOpening('2026-09-21');
    await setOpening(null);
    await expect(codeOf(buy(await world.newClient('Abierto')))).resolves.toBe(
      'resolved',
    );
  });

  it.each([null, '2026-10-05'])(
    'is open to a store reviewer with the opening date at %s',
    async (openingDate) => {
      await setOpening(openingDate);
      const settings = createPrismaStudioSettings(world.prisma, {
        now: () => now,
      });

      await expect(settings.rules()).resolves.toMatchObject({
        bookingOpen: false,
        openingDate,
      });
      await expect(
        runInStoreReviewScope('review', () => settings.rules()),
      ).resolves.toMatchObject({ bookingOpen: true });
      const reviewer = await world.newClient('Reviewer');
      await expect(
        codeOf(runInStoreReviewScope('review', () => buy(reviewer))),
      ).resolves.toBe('resolved');
    },
  );
});
