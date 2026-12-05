import { randomUUID } from 'node:crypto';
import { PaymentKind, PaymentState } from '../../src/generated/prisma/client';
import { BookingAccessDeniedError } from '../../src/booking/commands/create-booking';
import {
  fixtures,
  now,
  PaymentWorld,
  plan,
  startPaymentWorld,
  today,
} from './payment-lifecycle-test-support';

// Follow-up 329: «Pagos · Revisados» lists the transfers already decided,
// newest decision first, with who decided them; the review names them too.
describe('decided transfers (PostgreSQL)', () => {
  let world: PaymentWorld;

  beforeAll(async () => {
    world = await startPaymentWorld();
  });

  afterAll(async () => {
    await world?.stop();
  });

  // Later than any fixture decision, so these lead the list.
  const at = (minute: number) => new Date(Date.UTC(2030, 0, 2, 14, minute, 0));

  // An Evaluation transfer needs no Purchase Intent, so it can be written
  // straight in any state.
  const transfer = async (input: {
    clientName: string;
    state: PaymentState;
    decidedByAccountId: string | null;
    decidedAt: Date | null;
    voidedByAccountId?: string;
  }) => {
    const client = await world.newClient(input.clientName);
    return world.prisma.payment.create({
      data: {
        clientId: client.clientId,
        planId: plan.id,
        planNameSnapshot: 'Evaluación nutricional',
        durationDaysSnapshot: plan.durationDays,
        classAllowanceSnapshot: 1,
        planPriceCentavos: 69_700,
        creditAppliedCentavos: 0,
        amountDueCentavos: 69_700,
        startsOn: today,
        method: 'TRANSFER',
        kind: PaymentKind.EVALUATION,
        state: input.state,
        ...(input.state === PaymentState.REJECTED
          ? { rejectionReason: 'El monto no coincide' }
          : {}),
        submittedByAccountId: client.accountId,
        submittedAt: now,
        decidedByAccountId: input.decidedByAccountId,
        decidedAt: input.decidedAt,
        ...(input.voidedByAccountId === undefined
          ? {}
          : {
              voidedByAccountId: input.voidedByAccountId,
              voidedAt: at(50),
              voidReason: 'Registrado por error',
            }),
      },
      select: { id: true },
    });
  };

  const nameOf = async (accountId: string) =>
    (
      await world.prisma.account.findUniqueOrThrow({
        where: { id: accountId },
        select: { staffMember: { select: { name: true } } },
      })
    ).staffMember!.name;

  it('lists decided transfers newest first, a page at a time, with who decided', async () => {
    const administrator = await world.staffPrincipal(
      'paola.mendoza@example.com',
    );
    const paola = await nameOf(administrator.accountId);
    const approved = await transfer({
      clientName: 'Aprobada',
      state: PaymentState.CONFIRMED,
      decidedByAccountId: administrator.accountId,
      decidedAt: at(10),
    });
    const rejected = await transfer({
      clientName: 'Rechazada',
      state: PaymentState.REJECTED,
      decidedByAccountId: administrator.accountId,
      decidedAt: at(20),
    });
    const voided = await transfer({
      clientName: 'Anulada',
      state: PaymentState.VOIDED,
      decidedByAccountId: administrator.accountId,
      decidedAt: at(5),
      voidedByAccountId: administrator.accountId,
    });
    const pending = await transfer({
      clientName: 'Pendiente',
      state: PaymentState.PENDING,
      decidedByAccountId: null,
      decidedAt: null,
    });
    const cashBuyer = await world.newClient('Efectivo');
    const cash = await world.commands().recordCashPayment(
      {
        clientId: cashBuyer.clientId,
        planId: plan.id,
        branchId: fixtures.branches.find((b) => b.name === 'Centro')!.id,
      },
      await world.staffPrincipal('camila.rojas@example.com'),
      randomUUID(),
    );

    const first = await world
      .commands()
      .listDecidedPayments(administrator, { after: null, limit: 2 });
    expect(first.items).toEqual([
      expect.objectContaining({
        id: rejected.id,
        clientName: 'Rechazada',
        outcome: 'rejected',
        decidedAt: at(20),
        decidedByName: paola,
        amountDueCentavos: 69_700,
        kind: 'evaluation',
        planName: 'Evaluación nutricional',
      }),
      expect.objectContaining({ id: approved.id, outcome: 'approved' }),
    ]);
    expect(first.nextCursor).not.toBeNull();

    const [rest, all] = await Promise.all([
      world.commands().listDecidedPayments(administrator, {
        after: { createdAt: at(10), id: approved.id },
        limit: 1,
      }),
      world.commands().listDecidedPayments(administrator, {
        after: null,
        limit: 50,
      }),
    ]);
    expect(rest.items).toEqual([
      expect.objectContaining({
        id: voided.id,
        outcome: 'voided',
        voidedAt: at(50),
        voidedByName: paola,
      }),
    ]);
    const listed = all.items.map((item) => item.id);
    expect(listed).not.toContain(pending.id);
    expect(listed).not.toContain(cash.id);

    await expect(
      world
        .commands()
        .readPaymentReview({ paymentId: voided.id }, administrator),
    ).resolves.toMatchObject({
      decidedByName: paola,
      voidedByName: paola,
      voidedAt: at(50),
    });
    const stillPending = await world
      .commands()
      .readPaymentReview({ paymentId: pending.id }, administrator);
    expect(stillPending).not.toHaveProperty('decidedByName');
  });

  it('is the Administrator’s alone', async () => {
    const assistant = await world.staffPrincipal('camila.rojas@example.com');
    await expect(
      world
        .commands()
        .listDecidedPayments(assistant, { after: null, limit: 10 }),
    ).rejects.toBeInstanceOf(BookingAccessDeniedError);
  });
});
