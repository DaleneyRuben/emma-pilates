import type { Prisma, PrismaClient } from '../../../generated/prisma/client';
import {
  AuditActorKind,
  AuditOutcome,
  PaymentKind,
  PaymentMethod,
  PaymentState,
} from '../../../generated/prisma/client';
import { retrySerializable } from '../../../database/retry-serializable';
import {
  recordNotification as defaultNotificationRecorder,
  type NotificationRecorder,
} from '../../../notifications/prisma-notification-store';
import type { AuditActor } from '../../../system-identity/authentication/audit-actor';
import type { ObservedPayment } from './observe-payment';
import { ObservationError } from './observation-errors';

type Transaction = Prisma.TransactionClient;

export const recordObservationAudit = (
  transaction: Transaction,
  input: {
    actionCode: string;
    actor: AuditActor;
    paymentId: string;
    now: Date;
    metadata: Prisma.InputJsonObject;
  },
) =>
  transaction.auditRecord.create({
    data: {
      actionCode: input.actionCode,
      outcome: AuditOutcome.SUCCEEDED,
      actorKind: AuditActorKind.ACCOUNT,
      actorAccountId: input.actor.accountId,
      actorRole: input.actor.role,
      impersonationId: input.actor.impersonationId,
      targetType: 'payment',
      targetId: input.paymentId,
      correlationId: input.paymentId,
      occurredAt: input.now,
      metadata: input.metadata,
    },
  });

export const clientAccountOf = async (
  transaction: Transaction,
  clientId: string,
): Promise<string | null> =>
  (
    await transaction.client.findUniqueOrThrow({
      where: { id: clientId },
      select: { account: { select: { id: true } } },
    })
  ).account?.id ?? null;

// Booking ADR-0015: an Observation is a row of its own beside the confirmed
// Payment, which stays as it was.
export const createPrismaObservation = (
  prisma: PrismaClient,
  dependencies: { recordNotification?: NotificationRecorder } = {},
) => {
  const recordNotification =
    dependencies.recordNotification ?? defaultNotificationRecorder;

  const observeInTransaction = async (
    transaction: Transaction,
    input: { paymentId: string; reason: string; actor: AuditActor; now: Date },
  ): Promise<ObservedPayment> => {
    const payment = await transaction.payment.findUnique({
      where: { id: input.paymentId },
      select: {
        id: true,
        clientId: true,
        state: true,
        method: true,
        kind: true,
        planNameSnapshot: true,
        subscription: { select: { id: true } },
        observations: { where: { endedAt: null }, select: { id: true } },
      },
    });
    if (payment === null) throw new ObservationError('payment_not_found');
    if (
      payment.state !== PaymentState.CONFIRMED ||
      payment.method !== PaymentMethod.TRANSFER ||
      payment.kind !== PaymentKind.PLAN ||
      payment.subscription === null
    ) {
      throw new ObservationError('payment_not_observable');
    }
    if (payment.observations.length > 0) {
      throw new ObservationError('payment_already_observed');
    }

    const observation = await transaction.paymentObservation.create({
      data: {
        paymentId: payment.id,
        observedByAccountId: input.actor.accountId,
        observedAt: input.now,
        reason: input.reason,
      },
      select: { id: true },
    });
    await recordObservationAudit(transaction, {
      actionCode: 'payment.observed',
      actor: input.actor,
      paymentId: payment.id,
      now: input.now,
      metadata: {
        clientId: payment.clientId,
        observationId: observation.id,
        reason: input.reason,
      },
    });
    const accountId = await clientAccountOf(transaction, payment.clientId);
    if (accountId !== null) {
      await recordNotification(transaction, {
        accountId,
        category: 'subscription_payment',
        type: 'payment_observed',
        businessEventKey: `payment-observed:${observation.id}`,
        title: 'Revisa tu pago',
        // BG-2 (board C19): one short line.
        message: `Regulariza el pago de tu plan ${payment.planNameSnapshot} para reservar.`,
        destination: { type: 'payment', id: payment.id },
        occurredAt: input.now,
      });
    }
    return {
      paymentId: payment.id,
      observationId: observation.id,
      reason: input.reason,
      observedAt: input.now,
    };
  };

  const observe = (input: {
    paymentId: string;
    reason: string;
    actor: AuditActor;
    now: Date;
  }): Promise<ObservedPayment> =>
    retrySerializable(() =>
      prisma.$transaction(
        (transaction) => observeInTransaction(transaction, input),
        { isolationLevel: 'Serializable' },
      ),
    );

  return { observe };
};
