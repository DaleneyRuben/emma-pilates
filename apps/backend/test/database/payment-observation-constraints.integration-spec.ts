import {
  now,
  PaymentWorld,
  startPaymentWorld,
} from './payment-lifecycle-test-support';

// Booking ADR-0015: the database keeps one live Observation per Payment, one
// pending Regularization per Observation, and complete end and decision
// records, whatever the code above it does.
describe('payment observation constraints (PostgreSQL)', () => {
  let world: PaymentWorld;
  let adminAccountId: string;

  beforeAll(async () => {
    world = await startPaymentWorld();
    adminAccountId = (await world.staffPrincipal('paola.mendoza@example.com'))
      .accountId;
  });

  afterAll(async () => {
    await world?.stop();
  });

  const confirmedPayment = async () => {
    const { paymentId, client } = await world.confirmedTransfer('Observada');
    return { id: paymentId, clientAccountId: client.accountId };
  };

  const observe = (paymentId: string, reason = 'El banco no la muestra') =>
    world.prisma.paymentObservation.create({
      data: {
        paymentId,
        observedByAccountId: adminAccountId,
        observedAt: now,
        reason,
      },
      select: { id: true },
    });

  it('keeps one live Observation per Payment, and an ended one beside it', async () => {
    const payment = await confirmedPayment();
    const first = await observe(payment.id);

    await expect(observe(payment.id)).rejects.toThrow();

    await world.prisma.paymentObservation.update({
      where: { id: first.id },
      data: {
        endedAt: now,
        endedByAccountId: adminAccountId,
        endCause: 'regularized',
      },
    });
    await expect(observe(payment.id)).resolves.toHaveProperty('id');
  });

  it('asks for a trimmed reason of 1 to 300 characters', async () => {
    const payment = await confirmedPayment();
    await expect(observe(payment.id, '')).rejects.toThrow();
    await expect(observe(payment.id, ' con espacios ')).rejects.toThrow();
    await expect(observe(payment.id, 'x'.repeat(301))).rejects.toThrow();
    await expect(observe(payment.id, 'x'.repeat(300))).resolves.toHaveProperty(
      'id',
    );
  });

  it('records who ended an Observation, when, and why, all or nothing', async () => {
    const payment = await confirmedPayment();
    const observation = await observe(payment.id);
    const end = (data: Record<string, unknown>) =>
      world.prisma.paymentObservation.update({
        where: { id: observation.id },
        data,
      });

    await expect(end({ endedAt: now })).rejects.toThrow();
    await expect(
      end({
        endedAt: now,
        endedByAccountId: adminAccountId,
        endCause: 'other',
      }),
    ).rejects.toThrow();
    await expect(
      end({
        endedAt: now,
        endedByAccountId: adminAccountId,
        endCause: 'voided',
      }),
    ).resolves.toHaveProperty('endCause', 'voided');
  });

  it('keeps one pending Regularization per Observation, each decision complete', async () => {
    const payment = await confirmedPayment();
    const observation = await observe(payment.id);
    const submit = async () =>
      world.prisma.paymentRegularization.create({
        data: {
          observationId: observation.id,
          receiptImageAssetId: (
            await world.readyReceipt(payment.clientAccountId)
          ).id,
          submittedByAccountId: payment.clientAccountId,
          submittedAt: now,
          state: 'pending',
        },
        select: { id: true },
      });
    const first = await submit();
    await expect(submit()).rejects.toThrow();

    const decide = (data: Record<string, unknown>) =>
      world.prisma.paymentRegularization.update({
        where: { id: first.id },
        data,
      });
    await expect(decide({ state: 'rejected' })).rejects.toThrow();
    await expect(
      decide({
        state: 'rejected',
        decidedByAccountId: adminAccountId,
        decidedAt: now,
      }),
    ).rejects.toThrow();
    await expect(
      decide({
        state: 'approved',
        decidedByAccountId: adminAccountId,
        decidedAt: now,
        rejectionReason: 'No',
      }),
    ).rejects.toThrow();
    await decide({
      state: 'rejected',
      decidedByAccountId: adminAccountId,
      decidedAt: now,
      rejectionReason: 'El monto no coincide',
    });

    await expect(submit()).resolves.toHaveProperty('id');
  });
});
