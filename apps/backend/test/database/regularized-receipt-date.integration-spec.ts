import { createPrismaObservation } from '../../src/booking/payments/observation/prisma-observation';
import { createPrismaRegularization } from '../../src/booking/payments/observation/prisma-regularization';
import { auditActorOf } from '../../src/system-identity/authentication/audit-actor';
import {
  hour,
  now,
  startPaymentWorld,
  type PaymentWorld,
} from './payment-lifecycle-test-support';

describe('the date of a new receipt', () => {
  let world: PaymentWorld;
  beforeAll(async () => {
    world = await startPaymentWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });

  const resent = async () => {
    const admin = await world.staffPrincipal('paola.mendoza@example.com');
    const { paymentId, client } = await world.confirmedTransfer('Mariana');
    await createPrismaObservation(world.prisma).observe({
      paymentId,
      reason: 'El banco no la muestra.',
      actor: auditActorOf(admin),
      now: new Date(now.getTime() + hour),
    });
    const later = new Date(now.getTime() + 48 * hour);
    const receipt = await world.readyReceipt(client.accountId);
    await createPrismaRegularization(world.prisma).submit({
      paymentId,
      imageAssetId: receipt.id,
      principal: client,
      now: later,
    });
    return { admin, later, paymentId };
  };

  it('the queue row carries the date of the new receipt', async () => {
    const { admin, later, paymentId } = await resent();
    const row = (await world.commands(later).listPendingPayments(admin)).find(
      ({ id }) => id === paymentId,
    );
    expect(row?.submittedAt).toEqual(later);
  });

  it('the review of the new receipt carries the date of the new receipt', async () => {
    const { admin, later, paymentId } = await resent();
    const review = await world
      .commands(later)
      .readPaymentReview({ paymentId }, admin);
    expect(review.regularizationPending).toBe(true);
    expect(review.submittedAt).toEqual(later);
  });
});
