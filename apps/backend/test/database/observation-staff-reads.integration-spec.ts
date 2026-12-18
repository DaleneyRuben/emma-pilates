import { createPrismaObservation } from '../../src/booking/payments/observation/prisma-observation';
import { createPrismaRegularization } from '../../src/booking/payments/observation/prisma-regularization';
import { createPrismaReceiptRead } from '../../src/booking/payments/prisma-receipt-read';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import type { AuthenticatedPrincipal } from '../../src/system-identity/authentication/resolve-authenticated-principal';
import {
  auditActorOf,
  type AuditActor,
} from '../../src/system-identity/authentication/audit-actor';
import {
  now,
  PaymentWorld,
  startPaymentWorld,
} from './payment-lifecycle-test-support';

// Booking ADR-0015 (follow-up 331, S3–S5): Staff see who observed a sale, why,
// and whether it is still on hold; a new receipt waits in «Por revisar».
describe('an Observation on the Staff reads (PostgreSQL)', () => {
  let world: PaymentWorld;
  let admin: AuthenticatedPrincipal;
  let actor: AuditActor;
  const reason = 'El banco no muestra la transferencia.';

  beforeAll(async () => {
    world = await startPaymentWorld();
    admin = await world.staffPrincipal('paola.mendoza@example.com');
    actor = auditActorOf(admin);
  });

  afterAll(async () => {
    await world?.stop();
  });

  const observed = async (name: string) => {
    const sale = await world.confirmedTransfer(name);
    await createPrismaObservation(world.prisma).observe({
      paymentId: sale.paymentId,
      reason,
      actor,
      now,
    });
    return sale;
  };

  const decidedRow = async (paymentId: string) =>
    (
      await world.commands().listDecidedPayments(admin, {
        after: null,
        limit: 50,
      })
    ).items.find((item) => item.id === paymentId);

  it('shows the hold on the review and on «Revisados»', async () => {
    const { paymentId } = await observed('Valeria');

    await expect(
      world.commands().readPaymentReview({ paymentId }, admin),
    ).resolves.toMatchObject({
      state: 'confirmed',
      observedAt: now,
      observedByName: 'Paola Mendoza',
      observeReason: reason,
      paused: true,
      regularizationPending: false,
    });
    await expect(decidedRow(paymentId)).resolves.toMatchObject({
      outcome: 'approved',
      observedAt: now,
      observedByName: 'Paola Mendoza',
      paused: true,
      regularizationPending: false,
    });
  });

  it('queues her new receipt as a Regularization and serves it', async () => {
    const { paymentId, client } = await observed('Mariana');
    const receipt = await world.readyReceipt(client.accountId);
    await createPrismaRegularization(world.prisma).submit({
      paymentId,
      imageAssetId: receipt.id,
      principal: client,
      now,
    });

    const pending = await world.commands().listPendingPayments(admin);
    expect(pending.find((entry) => entry.id === paymentId)).toMatchObject({
      regularization: true,
      submittedAt: now,
      receiptAvailable: true,
    });
    await expect(
      world.commands().readPaymentReview({ paymentId }, admin),
    ).resolves.toMatchObject({
      paused: true,
      regularizationPending: true,
      receipt: { imageAssetId: receipt.id },
    });
    // AFT-042: «Revisados» knows her new receipt arrived, as «Por confirmar» does.
    await expect(decidedRow(paymentId)).resolves.toMatchObject({
      paused: true,
      regularizationPending: true,
    });
    const asset = await world.prisma.imageAsset.findUniqueOrThrow({
      where: { id: receipt.id },
      select: { pendingObjectKey: true },
    });
    await expect(
      createPrismaReceiptRead(world.prisma).readReceiptObject(
        { paymentId, variant: 'readable' },
        admin,
      ),
    ).resolves.toMatchObject({ objectKey: asset.pendingObjectKey });

    await createPrismaRegularization(world.prisma).approve({
      paymentId,
      actor,
      now,
    });

    expect(
      (await world.commands().listPendingPayments(admin)).some(
        (entry) => entry.id === paymentId,
      ),
    ).toBe(false);
    const review = await world
      .commands()
      .readPaymentReview({ paymentId }, admin);
    expect(review).toMatchObject({
      paused: false,
      regularizationPending: false,
    });
    expect(review.observedAt).toBeUndefined();
    await expect(decidedRow(paymentId)).resolves.not.toHaveProperty(
      'observedAt',
    );
  });

  it('keeps the reason on a voided sale, no longer on hold', async () => {
    const { paymentId } = await observed('Sofía');
    await createPrismaVoidPayment(world.prisma).voidPayment({
      paymentId,
      reason: 'La transferencia nunca llegó',
      actor,
      now,
    });

    await expect(
      world.commands().readPaymentReview({ paymentId }, admin),
    ).resolves.toMatchObject({
      state: 'voided',
      voidedByName: 'Paola Mendoza',
      voidReason: 'La transferencia nunca llegó',
      observeReason: reason,
      paused: false,
    });
    await expect(decidedRow(paymentId)).resolves.toMatchObject({
      outcome: 'voided',
      paused: false,
    });
  });

  it('answers a sale never observed without a hold', async () => {
    const { paymentId } = await world.confirmedTransfer('Fabiola');
    const review = await world
      .commands()
      .readPaymentReview({ paymentId }, admin);
    expect(review).toMatchObject({
      paused: false,
      regularizationPending: false,
    });
    expect(review.observeReason).toBeUndefined();
  });
});
