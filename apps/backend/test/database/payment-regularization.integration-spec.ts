import { PrismaBookingCommands } from '../../src/booking/commands/prisma-booking-commands';
import { createPrismaObservation } from '../../src/booking/payments/observation/prisma-observation';
import { createPrismaRegularization } from '../../src/booking/payments/observation/prisma-regularization';
import { createPrismaAdministratorPayments } from '../../src/booking/payments/prisma-administrator-payments';
import { readCurrentStudioSettings } from '../../src/booking/studio-settings/prisma-studio-settings';
import { saveNextVersion } from '../../src/booking/studio-settings/save-next-version';
import type { NewNotification } from '../../src/notifications/prisma-notification-store';
import { readNotificationSubjects } from '../../src/notifications/prisma-notification-subjects';
import type { AuditActor } from '../../src/system-identity/authentication/audit-actor';
import {
  fixtures,
  now,
  PaymentWorld,
  startPaymentWorld,
} from './payment-lifecycle-test-support';

// Booking ADR-0015: the Client sends a new receipt for the observed Payment;
// the Administrator approves it (the hold lifts) or rejects it (it stays).
describe('regularize an observed payment (PostgreSQL)', () => {
  let world: PaymentWorld;
  let actor: AuditActor;
  const notices: NewNotification[] = [];
  const recordNotification = (
    _transaction: unknown,
    notification: NewNotification,
  ): Promise<void> => {
    notices.push(notification);
    return Promise.resolve();
  };

  beforeAll(async () => {
    world = await startPaymentWorld();
    const administrator = await world.staffPrincipal(
      'paola.mendoza@example.com',
    );
    actor = {
      accountId: administrator.accountId,
      role: 'ADMINISTRATOR',
      impersonationId: null,
    };
  });

  afterAll(async () => {
    await world?.stop();
  });

  const regularization = () =>
    createPrismaRegularization(world.prisma, { recordNotification });

  const observed = async (name: string) => {
    const sale = await world.confirmedTransfer(name);
    await createPrismaObservation(world.prisma).observe({
      paymentId: sale.paymentId,
      reason: 'El banco no muestra la transferencia.',
      actor,
      now,
    });
    return sale;
  };

  const upcoming = fixtures.sessions
    .filter((session) => session.startsAt > new Date('2026-09-22T12:00:00Z'))
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());

  it('takes a new receipt, and its approval lifts the hold', async () => {
    const { paymentId, client } = await observed('Valeria');
    const receipt = await world.readyReceipt(client.accountId);

    const submitted = await regularization().submit({
      paymentId,
      imageAssetId: receipt.id,
      principal: client,
      now,
    });
    expect(submitted).toMatchObject({ paymentId, state: 'pending' });
    // A retry with the same receipt answers the same Regularization.
    await expect(
      regularization().submit({
        paymentId,
        imageAssetId: receipt.id,
        principal: client,
        now,
      }),
    ).resolves.toMatchObject({ regularizationId: submitted.regularizationId });
    // A second receipt waits for the first decision.
    const other = await world.readyReceipt(client.accountId);
    await expect(
      regularization().submit({
        paymentId,
        imageAssetId: other.id,
        principal: client,
        now,
      }),
    ).rejects.toMatchObject({ code: 'regularization_pending_exists' });
    expect(notices.at(-1)).toMatchObject({
      type: 'payment_submitted',
      businessEventKey: `payment-regularization:${submitted.regularizationId}`,
      destination: { type: 'payment', id: paymentId },
    });

    await regularization().approve({ paymentId, actor, now });

    await expect(
      world.prisma.paymentObservation.findFirstOrThrow({
        where: { paymentId },
        select: { endedAt: true, endCause: true, endedByAccountId: true },
      }),
    ).resolves.toEqual({
      endedAt: now,
      endCause: 'regularized',
      endedByAccountId: actor.accountId,
    });
    expect(notices.at(-1)).toMatchObject({
      accountId: client.accountId,
      type: 'payment_regularized',
      title: 'Pago confirmado',
    });
    expect(notices.at(-1)?.message).toContain('Ya puedes volver a reservar.');
    const bookings = new PrismaBookingCommands(world.prisma, () => now);
    await expect(
      bookings.create({ sessionId: upcoming[0].id }, client),
    ).resolves.toHaveProperty('id');
    await expect(
      world.prisma.auditRecord.count({
        where: {
          targetId: paymentId,
          actionCode: {
            in: [
              'payment.regularization_submitted',
              'payment.regularization_approved',
            ],
          },
        },
      }),
    ).resolves.toBe(2);
  });

  // Audit V01-6: its Payment was confirmed before, so the bell said it was done.
  it('shows the new receipt to review, then with its own decision', async () => {
    const { paymentId, client } = await observed('Camila');
    const real = createPrismaRegularization(world.prisma);
    const send = async (at: Date) =>
      real.submit({
        paymentId,
        imageAssetId: (await world.readyReceipt(client.accountId)).id,
        principal: client,
        now: at,
      });
    const reviews = async () => {
      const rows = await world.prisma.notification.findMany({
        where: {
          accountId: actor.accountId,
          type: 'payment_submitted',
          destinationId: paymentId,
          businessEventKey: { startsWith: 'payment-regularization:' },
        },
        orderBy: { createdAt: 'asc' },
      });
      const subjects = await readNotificationSubjects(world.prisma, rows);
      return rows.map((row) => subjects.get(row.id)?.review);
    };
    // The admin web cannot show it, so it says how many wait in the Staff app.
    const waiting = async () =>
      (
        await createPrismaAdministratorPayments(world.prisma).list({
          page: 1,
          pageSize: 1,
          status: 'pending',
          invoice: 'all',
        })
      ).regularizationCount;
    const before = await waiting();
    const later = (minutes: number) =>
      new Date(now.getTime() + minutes * 60_000);

    await send(later(1));
    const pending = { outcome: 'pending', decidedByName: null };
    expect(await reviews()).toMatchObject([pending]);
    expect(await waiting()).toBe(before + 1);
    await real.reject({ paymentId, reason: 'Otro.', actor, now: later(2) });
    expect(await waiting()).toBe(before);
    await send(later(3));
    const rejected = {
      outcome: 'rejected',
      decidedByName: 'Paola Mendoza',
      decidedAt: later(2),
    };
    expect(await reviews()).toMatchObject([rejected, pending]);
    await real.approve({ paymentId, actor, now: later(4) });
    expect(await waiting()).toBe(before);
    expect(await reviews()).toMatchObject([
      rejected,
      { outcome: 'approved', decidedAt: later(4) },
    ]);
  });

  it('rejects a receipt with a reason she reads, and the hold stays', async () => {
    const { paymentId, client } = await observed('Mariana');
    const receipt = await world.readyReceipt(client.accountId);
    await regularization().submit({
      paymentId,
      imageAssetId: receipt.id,
      principal: client,
      now,
    });

    await regularization().reject({
      paymentId,
      reason: 'El monto no coincide.',
      actor,
      now,
    });

    expect(notices.at(-1)).toMatchObject({
      accountId: client.accountId,
      type: 'payment_regularization_rejected',
      message:
        'Motivo: El monto no coincide. Sube uno nuevo para regularizar tu pago.',
    });
    const bookings = new PrismaBookingCommands(world.prisma, () => now);
    await expect(
      bookings.create({ sessionId: upcoming[0].id }, client),
    ).rejects.toThrow('Subscription is on hold');
    // She may send another receipt.
    const again = await world.readyReceipt(client.accountId);
    await expect(
      regularization().submit({
        paymentId,
        imageAssetId: again.id,
        principal: client,
        now,
      }),
    ).resolves.toMatchObject({ state: 'pending' });
  });

  it('refuses a Payment that is not observed, another Client, or no pending receipt', async () => {
    const { paymentId, client } = await world.confirmedTransfer('Sofía');
    const receipt = await world.readyReceipt(client.accountId);
    await expect(
      regularization().submit({
        paymentId,
        imageAssetId: receipt.id,
        principal: client,
        now,
      }),
    ).rejects.toMatchObject({ code: 'payment_not_observed' });

    const sale = await observed('Fabiola');
    const stranger = await world.newClient('Otra');
    const strangerReceipt = await world.readyReceipt(stranger.accountId);
    await expect(
      regularization().submit({
        paymentId: sale.paymentId,
        imageAssetId: strangerReceipt.id,
        principal: stranger,
        now,
      }),
    ).rejects.toMatchObject({ code: 'payment_not_found' });
    await expect(
      regularization().approve({ paymentId: sale.paymentId, actor, now }),
    ).rejects.toMatchObject({ code: 'regularization_not_pending' });
  });

  // Booking ADR-0022. Last: the opening it sets closes booking for this world.
  it('does not promise booking before the studio opens it', async () => {
    const { paymentId, client } = await observed('Antes de abrir');
    const receipt = await world.readyReceipt(client.accountId);
    await regularization().submit({
      paymentId,
      imageAssetId: receipt.id,
      principal: client,
      now,
    });
    const settings = await readCurrentStudioSettings(world.prisma);
    await world.prisma.$transaction((transaction) =>
      saveNextVersion(transaction, {
        accountId: actor.accountId,
        at: now,
        values: {
          ...settings,
          version: settings.version + 1,
          openingDate: '2026-12-01',
        },
      }),
    );

    await regularization().approve({ paymentId, actor, now });

    expect(notices.at(-1)).toMatchObject({ type: 'payment_regularized' });
    expect(notices.at(-1)?.message).toMatch(/^Confirmamos tu pago del plan/);
    expect(notices.at(-1)?.message).not.toContain('reservar');
  });
});
