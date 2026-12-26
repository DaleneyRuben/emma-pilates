import { randomUUID } from 'node:crypto';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import { auditActorOf } from '../../src/system-identity/authentication/audit-actor';
import {
  fixtures,
  now,
  plan,
  startPaymentWorld,
  type PaymentWorld,
} from './payment-lifecycle-test-support';

const centro = fixtures.branches.find((branch) => branch.name === 'Centro')!;

// Review of presale fix B: the reply of a sale got lost, administration undid
// it, and reception charges again under the key the app still keeps. That is
// a new sale, never the undone one told as a success.
describe('a desk sale under the key of an undone one', () => {
  let world: PaymentWorld;

  beforeAll(async () => {
    world = await startPaymentWorld();
  });

  afterAll(async () => {
    await world?.stop();
  });

  const assistant = () => world.staffPrincipal('camila.rojas@example.com');
  const administrator = () => world.staffPrincipal('paola.mendoza@example.com');

  it('charges again after the first one was voided', async () => {
    const buyer = await world.newClient('Venta anulada');
    const key = randomUUID();
    const cash = async () =>
      world
        .commands()
        .recordCashPayment(
          { clientId: buyer.clientId, planId: plan.id, branchId: centro.id },
          await assistant(),
          key,
        );
    const first = await cash();
    await createPrismaVoidPayment(world.prisma).voidPayment({
      paymentId: first.id,
      reason: 'Se cobró por error',
      actor: auditActorOf(await administrator()),
      now,
    });

    const second = await cash();

    expect(second).toMatchObject({ state: 'confirmed' });
    expect(second.id).not.toBe(first.id);
    await expect(
      world.prisma.subscription.count({
        where: {
          clientId: buyer.clientId,
          state: 'ACTIVE',
          endedByVoid: false,
        },
      }),
    ).resolves.toBe(1);
    // The new sale is the one its key answers from now on.
    await expect(cash()).resolves.toMatchObject({ id: second.id });
  });

  it('takes a new receipt after the first one was rejected', async () => {
    const buyer = await world.newClient('Comprobante rechazado');
    const seller = await assistant();
    const key = randomUUID();
    const send = async () => {
      const receipt = await world.readyReceipt(seller.accountId);
      return world.commands().recordFrontDeskTransfer(
        {
          clientId: buyer.clientId,
          planId: plan.id,
          branchId: centro.id,
          imageAssetId: receipt.id,
        },
        seller,
        key,
      );
    };
    const first = await send();
    await world
      .commands()
      .rejectTransfer(
        { paymentId: first.id, reason: 'No se lee' },
        await administrator(),
      );

    await expect(send()).resolves.toMatchObject({ state: 'pending' });
  });
});
