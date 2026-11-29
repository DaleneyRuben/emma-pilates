import { randomUUID } from 'node:crypto';
import { retrySerializable } from '../../database/retry-serializable';
import { Prisma, type PrismaClient } from '../../generated/prisma/client';
import { AuditActorKind, AuditOutcome } from '../../generated/prisma/enums';
import {
  attachImageAsset,
  detachImageAsset,
} from '../../uploads/image-asset-attachments';
import {
  receiptObject,
  receiptObjectSelect,
} from '../../uploads/private-image-object';
import {
  recordNotification as defaultNotificationRecorder,
  type NotificationRecorder,
} from '../../notifications/prisma-notification-store';
import { civilText } from '../prisma-audit';
import type { PayoutQr, PayoutQrGateway } from './payout-qrs';

type Transaction = Prisma.TransactionClient;
const serializable = { isolationLevel: 'Serializable' } as const;
const current = { replacedAt: null } as const;
const qrSelect = {
  id: true,
  validUntil: true,
  createdAt: true,
  problemReportedAt: true,
  problemReason: true,
} as const;
type QrRow = {
  id: string;
  validUntil: Date | null;
  createdAt: Date;
  problemReportedAt: Date | null;
  problemReason: string | null;
};
const toPayoutQr = (row: QrRow): PayoutQr => ({
  id: row.id,
  validUntil: row.validUntil,
  uploadedAt: row.createdAt,
  problem:
    row.problemReportedAt === null
      ? null
      : { reportedAt: row.problemReportedAt, reason: row.problemReason },
});

// Owner, 2026-11-28: the push that sends her to «Mi QR de cobro».
const problemMessage = (reason: string | null) =>
  reason === null
    ? 'Administración avisó que tu QR de cobro tiene un problema. Sube uno nuevo para que puedan pagarte.'
    : `Administración avisó: «${reason}» Sube uno nuevo para que puedan pagarte.`;

// Two first uploads both see no current QR; the partial unique index refuses
// the second, and a fresh snapshot then replaces the first (BKM-017's retry).
const isCurrentQrTaken = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === 'P2002';

// FIX-072: `back_office.staff_payout_qrs` over the uploads-owned attach and
// detach slice (ADR-0076). A new QR ends the current one (`replaced_at`) and
// releases its photo, which also ends a reported problem; the row stays as
// history (ADR-0086). Audited on the person's Account as
// `staff_member.payout_qr_changed` and `…_problem_reported`.
export const createPrismaPayoutQrs = (
  prisma: PrismaClient,
  record: NotificationRecorder = defaultNotificationRecorder,
): PayoutQrGateway => {
  const findCurrent = (database: Transaction | PrismaClient, id: string) =>
    database.staffPayoutQr.findFirst({
      where: { staffMemberId: id, ...current },
      select: { ...qrSelect, imageAssetId: true },
    });

  return {
    findCurrent: async (staffMemberId) => {
      const qr = await findCurrent(prisma, staffMemberId);
      return qr === null ? null : toPayoutQr(qr);
    },

    replace: (input) =>
      retrySerializable(
        () =>
          prisma.$transaction(async (transaction: Transaction) => {
            await attachImageAsset(transaction, {
              imageAssetId: input.imageAssetId,
              ownerAccountId: input.accountId,
              purpose: 'payout_qr',
              now: input.now,
            });
            const previous = await findCurrent(
              transaction,
              input.staffMemberId,
            );
            if (previous !== null) {
              await transaction.staffPayoutQr.update({
                where: { id: previous.id },
                data: { replacedAt: input.now },
              });
              await detachImageAsset(transaction, {
                imageAssetId: previous.imageAssetId,
                now: input.now,
              });
            }
            const qr = await transaction.staffPayoutQr.create({
              data: {
                staffMemberId: input.staffMemberId,
                imageAssetId: input.imageAssetId,
                validUntil: input.validUntil,
                uploadedByAccountId: input.accountId,
                createdAt: input.now,
              },
              select: qrSelect,
            });
            await transaction.auditRecord.create({
              data: {
                actionCode: 'staff_member.payout_qr_changed',
                outcome: AuditOutcome.SUCCEEDED,
                actorKind: AuditActorKind.ACCOUNT,
                actorAccountId: input.actor.accountId,
                actorRole: input.actor.role,
                impersonationId: input.actor.impersonationId,
                targetType: 'account',
                targetId: input.accountId,
                correlationId: randomUUID(),
                metadata: {
                  payoutQrId: qr.id,
                  validUntil:
                    qr.validUntil === null ? null : civilText(qr.validUntil),
                  replaced: previous !== null,
                },
                occurredAt: input.now,
              },
            });
            return toPayoutQr(qr);
          }, serializable),
        { retryAlso: isCurrentQrTaken },
      ),

    readImage: async (input) => {
      const qr = await prisma.staffPayoutQr.findFirst({
        where: {
          id: input.payoutQrId,
          ...current,
          ...(input.staffMemberId === null
            ? {}
            : { staffMemberId: input.staffMemberId }),
        },
        select: {
          problemReportedAt: true,
          imageAsset: { select: receiptObjectSelect(input.variant) },
        },
      });
      const image = receiptObject(qr?.imageAsset);
      return qr === null || image === null
        ? null
        : { ...image, problemReported: qr.problemReportedAt !== null };
    },

    reportProblem: (input) =>
      prisma.$transaction(async (transaction: Transaction) => {
        const qr = await transaction.staffPayoutQr.findFirst({
          where: { staffMemberId: input.staffMemberId, ...current },
          select: {
            id: true,
            staffMember: { select: { account: { select: { id: true } } } },
          },
        });
        if (qr === null) return null;
        const flagged = await transaction.staffPayoutQr.update({
          where: { id: qr.id },
          data: {
            problemReportedAt: input.now,
            problemReason: input.reason,
            problemReportedByAccountId: input.reporterAccountId,
          },
          select: qrSelect,
        });
        const accountId = qr.staffMember.account?.id;
        if (accountId !== undefined) {
          await record(transaction, {
            accountId,
            category: 'reminder',
            type: 'payout_qr_problem',
            businessEventKey: `payout-qr-problem:${qr.id}:${input.now.toISOString()}`,
            title: 'Tu QR de cobro tiene un problema',
            message: problemMessage(input.reason),
            destination: { type: 'payout_qr', id: qr.id },
            occurredAt: input.now,
          });
        }
        await transaction.auditRecord.create({
          data: {
            actionCode: 'staff_member.payout_qr_problem_reported',
            outcome: AuditOutcome.SUCCEEDED,
            actorKind: AuditActorKind.ACCOUNT,
            actorAccountId: input.actor.accountId,
            actorRole: input.actor.role,
            impersonationId: input.actor.impersonationId,
            targetType: 'account',
            targetId: accountId ?? null,
            correlationId: randomUUID(),
            metadata: { payoutQrId: qr.id, reason: input.reason },
            occurredAt: input.now,
          },
        });
        return toPayoutQr(flagged);
      }),
  };
};
