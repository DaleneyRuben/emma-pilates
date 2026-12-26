import { randomUUID } from 'node:crypto';
import { createQrHolds } from '../../src/booking/payments/qr-hold/qr-hold';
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

  it('refuses a purchase in the app at each of its steps', async () => {
    const started = await world.newClient('Empezó');
    const withReceipt = await world.newClient('Con comprobante');
    const late = await world.newClient('Sin empezar');
    const first = await buy(started);
    const second = await buy(withReceipt);
    await attach(withReceipt, second.id);
    await setOpening(null);

    await expect(codeOf(buy(late))).resolves.toBe(refusal);
    await expect(codeOf(attach(started, first.id))).resolves.toBe(refusal);
    await expect(codeOf(submit(withReceipt, second.id))).resolves.toBe(refusal);
    await expect(
      world.prisma.payment.count({
        where: { clientId: { in: [late.clientId, withReceipt.clientId] } },
      }),
    ).resolves.toBe(0);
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
