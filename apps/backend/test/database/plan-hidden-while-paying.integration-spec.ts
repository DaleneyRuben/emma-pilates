import { randomUUID } from 'node:crypto';
import { at, startHealthPauseWorld } from './health-pause-test-support';
import { codeOf } from './payment-lifecycle-test-support';

// Audit finding 4-29: hiding a Plan stops new purchases, not the one she is
// already paying.
describe('a plan hidden while somebody is paying it', () => {
  let world: Awaited<ReturnType<typeof startHealthPauseWorld>>;

  beforeAll(async () => {
    world = await startHealthPauseWorld();
  });
  afterAll(() => world?.stop());

  it('takes her receipt and confirms it, and sells no other', async () => {
    const when = at('2026-11-10');
    const plan = await world.prisma.plan.create({
      data: {
        name: 'Se oculta',
        durationDays: 30,
        classAllowance: 8,
        priceCentavos: 29_000,
        displayOrder: 50,
      },
    });
    const client = await world.newClient('Ya pagaba');
    const buyer = world.commands(when);
    const intent = await buyer.createPurchaseIntent(
      { planId: plan.id },
      client,
      randomUUID(),
    );
    await world.prisma.plan.update({
      where: { id: plan.id },
      data: { hiddenAt: when },
    });

    const receipt = await world.readyReceipt(client.accountId);
    await buyer.attachReceipt(
      { purchaseIntentId: intent.id, imageAssetId: receipt.id },
      client,
      randomUUID(),
    );
    const payment = await buyer.submitTransfer(
      { purchaseIntentId: intent.id },
      client,
      randomUUID(),
    );
    expect(payment).toMatchObject({
      state: 'pending',
      amountDueCentavos: intent.amountDueCentavos,
    });
    await expect(
      world
        .commands(when)
        .confirmTransfer({ paymentId: payment.id }, world.administrator),
    ).resolves.toMatchObject({ state: 'confirmed' });

    const other = await world.newClient('Llega tarde');
    await expect(
      codeOf(
        buyer.createPurchaseIntent({ planId: plan.id }, other, randomUUID()),
      ),
    ).resolves.toBe('plan_not_purchasable');
  });
});
