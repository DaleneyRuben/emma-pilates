import { randomUUID } from 'node:crypto';
import { AdministrationError } from '../../src/booking/administration/administration-errors';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import { auditActorOf } from '../../src/system-identity/authentication/audit-actor';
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

// Staff usability 3.3 and 3.7: the Coordinator sells, and the seller tells
// administration when a sale is wrong.
describe('coordinator sales and sale mistake reports', () => {
  let world: EvaluationTestWorld;

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
  });

  afterAll(async () => {
    await world?.stop();
  });

  it('sells in cash as the Coordinator and reports the mistake once', async () => {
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

    const mistakes = createPrismaSaleMistakes(world.prisma, {
      recordNotification,
      now: () => fixtureNow,
    });
    await expect(mistakes.read(sale.id, carolina)).resolves.toBeNull();
    await expect(
      codeOf(
        mistakes.report(
          sale.id,
          'Otro plan',
          await world.principalOf('camila.rojas@example.com'),
        ),
      ),
    ).resolves.toBe('administration_access_denied');
    await expect(
      codeOf(mistakes.report(randomUUID(), 'Otro plan', carolina)),
    ).resolves.toBe('sale_not_found');

    const first = await mistakes.report(
      sale.id,
      ' Cobré el plan equivocado ',
      carolina,
    );
    // BG-12: administration sees who sold it and who reported it.
    expect(first).toEqual({
      reason: 'Cobré el plan equivocado',
      reportedAt: fixtureNow,
      soldByName: 'Carolina Rivas',
      reportedByName: 'Carolina Rivas',
      // Audit finding 2-159, board E-D43: «Vendido · … · Centro».
      branchName: 'Centro',
    });
    await expect(
      mistakes.report(sale.id, 'Otra vez', carolina),
    ).resolves.toEqual(first);
    await expect(mistakes.read(sale.id, carolina)).resolves.toEqual(first);
    // Only the seller and an Administrator read the reason.
    await expect(
      codeOf(
        mistakes.read(
          sale.id,
          await world.principalOf('camila.rojas@example.com'),
        ),
      ),
    ).resolves.toBe('administration_access_denied');
    await expect(
      mistakes.read(
        sale.id,
        await world.principalOf('paola.mendoza@example.com'),
      ),
    ).resolves.toEqual(first);
    await expect(codeOf(mistakes.read(randomUUID(), carolina))).resolves.toBe(
      'sale_not_found',
    );
    expect(
      await world.prisma.notification.count({
        where: { type: 'sale_mistake_reported', destinationId: sale.id },
      }),
    ).toBeGreaterThan(0);

    // Audit finding 2-175: voiding the sale puts it right.
    const paola = await world.principalOf('paola.mendoza@example.com');
    await createPrismaVoidPayment(world.prisma).voidPayment({
      paymentId: sale.id,
      reason: 'Plan equivocado',
      actor: auditActorOf(paola),
      now: fixtureNow,
    });
    expect(
      await world.prisma.notification.count({
        where: { destinationId: sale.id, readAt: null },
      }),
    ).toBe(0);
  });
});
