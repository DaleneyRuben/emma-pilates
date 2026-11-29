import { ImageAssetNotAttachableError } from '../../uploads/image-asset-attachments';
import type { ReceiptVariant } from '../../uploads/private-image-object';
import {
  auditActorOf,
  type AuditActor,
} from '../../system-identity/authentication/audit-actor';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { BackOfficeError, requireAdministrator } from '../back-office-errors';

/** The Administrator's report that a QR does not pay (owner, 2026-11-28). */
export type PayoutQrProblem = { reportedAt: Date; reason: string | null };

export type PayoutQr = {
  id: string;
  /** Kept only from 1.3.0 builds, which still send a last valid day. */
  validUntil: Date | null;
  uploadedAt: Date;
  problem: PayoutQrProblem | null;
};

type ImageObject = { objectKey: string; mediaType: string };

export type PayoutQrGateway = {
  findCurrent: (staffMemberId: string) => Promise<PayoutQr | null>;
  // Ends the current QR (if any) and keeps the new one, in one transaction.
  replace: (input: {
    staffMemberId: string;
    accountId: string;
    imageAssetId: string;
    validUntil: Date | null;
    actor: AuditActor;
    now: Date;
  }) => Promise<PayoutQr>;
  // Only a current QR; `staffMemberId` limits it to that person's.
  readImage: (input: {
    payoutQrId: string;
    variant: ReceiptVariant;
    staffMemberId: string | null;
  }) => Promise<(ImageObject & { problemReported: boolean }) | null>;
  // Marks the current QR and tells its owner; null when she has none.
  reportProblem: (input: {
    staffMemberId: string;
    reason: string | null;
    reporterAccountId: string;
    actor: AuditActor;
    now: Date;
  }) => Promise<PayoutQr | null>;
};

export const problemReasonMaxLength = 140;
const civilDatePattern = /^(\d{4})-(\d{2})-(\d{2})$/;

// A 1.3.0 build still sends the last valid day; a real day is kept.
const civilDay = (value: string): Date | null => {
  const match = civilDatePattern.exec(value);
  if (match === null) return null;
  const [, year, month, day] = match.map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day
    ? date
    : null;
};

// Every role on the team is paid a salary and keeps a payout QR.
const ownStaffMemberId = (principal: AuthenticatedPrincipal): string => {
  if (principal.identity.kind !== 'staff') {
    throw new BackOfficeError('back_office_access_denied');
  }
  return principal.identity.staffMemberId;
};

// FIX-072, owner 2026-11-28: each staff member keeps the QR her bank gives
// her; the Administrator pays by it, or reports a problem and stops seeing
// it until a new one comes.
export const createPayoutQrs = (dependencies: {
  gateway: PayoutQrGateway;
  now: () => Date;
}) => {
  const { gateway } = dependencies;

  return {
    readOwn: async (principal: AuthenticatedPrincipal) =>
      gateway.findCurrent(ownStaffMemberId(principal)),

    setOwn: async (
      command: { imageAssetId: string; validUntil?: string },
      principal: AuthenticatedPrincipal,
    ): Promise<PayoutQr> => {
      const staffMemberId = ownStaffMemberId(principal);
      const validUntil =
        command.validUntil === undefined ? null : civilDay(command.validUntil);
      if (command.validUntil !== undefined && validUntil === null) {
        throw new BackOfficeError('payout_qr_valid_until_invalid');
      }
      try {
        return await gateway.replace({
          staffMemberId,
          accountId: principal.accountId,
          imageAssetId: command.imageAssetId,
          validUntil,
          actor: auditActorOf(principal),
          now: dependencies.now(),
        });
      } catch (error) {
        if (error instanceof ImageAssetNotAttachableError) {
          throw new BackOfficeError('payout_qr_not_ready');
        }
        throw error;
      }
    },

    readForStaffMember: async (
      query: { staffMemberId: string },
      principal: AuthenticatedPrincipal,
    ) => {
      requireAdministrator(principal);
      return gateway.findCurrent(query.staffMemberId);
    },

    reportProblem: async (
      command: { staffMemberId: string; reason?: string },
      principal: AuthenticatedPrincipal,
    ): Promise<PayoutQr> => {
      requireAdministrator(principal);
      const reason = command.reason?.trim() ?? '';
      if (reason.length > problemReasonMaxLength) {
        throw new BackOfficeError('payout_qr_problem_reason_invalid');
      }
      const flagged = await gateway.reportProblem({
        staffMemberId: command.staffMemberId,
        reason: reason === '' ? null : reason,
        reporterAccountId: principal.accountId,
        actor: auditActorOf(principal),
        now: dependencies.now(),
      });
      if (flagged === null) throw new BackOfficeError('payout_qr_not_found');
      return flagged;
    },

    readOwnImage: async (
      query: { payoutQrId: string; variant: ReceiptVariant },
      principal: AuthenticatedPrincipal,
    ): Promise<ImageObject> => {
      const image = await gateway.readImage({
        ...query,
        staffMemberId: ownStaffMemberId(principal),
      });
      if (image === null) throw new BackOfficeError('payout_qr_not_found');
      return { objectKey: image.objectKey, mediaType: image.mediaType };
    },

    readImageForAdministrator: async (
      query: { payoutQrId: string; variant: ReceiptVariant },
      principal: AuthenticatedPrincipal,
    ): Promise<ImageObject> => {
      requireAdministrator(principal);
      const image = await gateway.readImage({ ...query, staffMemberId: null });
      if (image === null) throw new BackOfficeError('payout_qr_not_found');
      if (image.problemReported) {
        throw new BackOfficeError('payout_qr_problem_reported');
      }
      return { objectKey: image.objectKey, mediaType: image.mediaType };
    },
  };
};

export type PayoutQrs = ReturnType<typeof createPayoutQrs>;
