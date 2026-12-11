import { randomUUID } from 'node:crypto';
import { PaymentKind, PaymentState } from '../../src/generated/prisma/client';
import { AdministrationError } from '../../src/booking/administration/administration-errors';
import { createPrismaClientSales } from '../../src/booking/payments/client-sales/prisma-client-sales';
import { createPrismaSaleMistakes } from '../../src/booking/payments/mistake-reports/prisma-sale-mistakes';
import { createPrismaPaymentCommands } from '../../src/booking/payments/prisma-payment-commands';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import {
  branchIdOf,
  fixtureNow,
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

const codeOf = (work: Promise<unknown>): Promise<string> =>
  work.then(
    () => 'resolved',
    (error: unknown) =>
      error instanceof AdministrationError ? error.code : String(error),
  );

// BG-11 (boards E-C15, C15T): «Ventas» on the Client's file, each with
// «Avisar a administración».
describe('the Client’s sales on her file', () => {
  let world: EvaluationTestWorld;
  const sales = () => createPrismaClientSales(world.prisma);

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
  });

  afterAll(async () => {
    await world?.stop();
  });

  it('lists her sales newest first, with who sold each and any mistake report', async () => {
    const carolina = await world.principalOf('carolina.rivas@example.com');
    const lucia = await world.principalOf('lucia@example.com');
    const clientId =
      lucia.identity.kind === 'client' ? lucia.identity.clientId : '';
    const sale = await createPrismaPaymentCommands(world.prisma, {
      now: () => fixtureNow,
    }).recordCashPayment(
      {
        clientId,
        planId: deterministicId('plan:paquete-12'),
        branchId: branchIdOf('centro'),
      },
      carolina,
      randomUUID(),
    );
    await createPrismaSaleMistakes(world.prisma, {
      recordNotification,
      now: () => fixtureNow,
    }).report(sale.id, 'Otro plan', carolina);

    const mine = await sales().list(clientId, carolina);
    expect(mine.items[0]).toEqual({
      paymentId: sale.id,
      kind: 'plan',
      planName: 'Paquete de 12 clases',
      amountCentavos: sale.amountDueCentavos,
      method: 'cash',
      state: 'confirmed',
      branchName: 'Centro',
      soldAt: fixtureNow,
      soldByName: 'Carolina Rivas',
      soldByYou: true,
      mistakeReportedAt: fixtureNow,
    });

    const asAdministrator = await sales().list(
      clientId,
      await world.principalOf('paola.mendoza@example.com'),
    );
    expect(asAdministrator.items[0]).toMatchObject({
      paymentId: sale.id,
      soldByYou: false,
    });
    await expect(
      sales().list(
        clientId,
        await world.principalOf('camila.rojas@example.com'),
      ),
    ).resolves.toMatchObject({ items: [{ paymentId: sale.id }] });
  });

  // Tester NEW-E: a paid Evaluation stores her Plan name as its snapshot, so
  // «Ventas» names it the way «Revisados» does.
  it('names an Evaluation sale «Evaluación nutricional»', async () => {
    const carolina = await world.principalOf('carolina.rivas@example.com');
    const lucia = await world.principalOf('lucia@example.com');
    const clientId =
      lucia.identity.kind === 'client' ? lucia.identity.clientId : '';
    const evaluation = await world.prisma.payment.create({
      data: {
        clientId,
        planId: deterministicId('plan:paquete-8'),
        planNameSnapshot: 'Paquete de 8 clases',
        durationDaysSnapshot: 30,
        classAllowanceSnapshot: 1,
        planPriceCentavos: 7_000,
        creditAppliedCentavos: 0,
        amountDueCentavos: 7_000,
        startsOn: fixtureNow,
        method: 'TRANSFER',
        kind: PaymentKind.EVALUATION,
        state: PaymentState.PENDING,
        submittedByAccountId: lucia.accountId,
        submittedAt: new Date(fixtureNow.getTime() + 60_000),
      },
      select: { id: true },
    });

    const listed = await sales().list(clientId, carolina);
    expect(listed.items[0]).toMatchObject({
      paymentId: evaluation.id,
      kind: 'evaluation',
      planName: 'Evaluación nutricional',
    });
  });

  it('refuses other Roles and unknown Clients', async () => {
    const lucia = await world.principalOf('lucia@example.com');
    const clientId =
      lucia.identity.kind === 'client' ? lucia.identity.clientId : '';
    await expect(
      codeOf(
        sales().list(
          clientId,
          await world.principalOf('emma.vargas@example.com'),
        ),
      ),
    ).resolves.toBe('administration_access_denied');
    await expect(codeOf(sales().list(clientId, lucia))).resolves.toBe(
      'administration_access_denied',
    );
    await expect(
      codeOf(
        sales().list(
          randomUUID(),
          await world.principalOf('camila.rojas@example.com'),
        ),
      ),
    ).resolves.toBe('client_not_found');
  });
});
