import { randomUUID } from 'node:crypto';
import type { PrismaClient } from '../../generated/prisma/client';
import {
  AuditActorKind,
  AuditOutcome,
  EmailSuppressionReason,
} from '../../generated/prisma/enums';
import { toPrismaBytes } from '../../database/prisma-bytes';
import { auditActorOf } from '../authentication/audit-actor';
import type { AuthenticatedPrincipal } from '../authentication/resolve-authenticated-principal';
import type { ProviderSuppressionList } from './resend-suppression-list';

export class EmailBounceAccessDeniedError extends Error {}
export class EmailBounceClientNotFoundError extends Error {}
/** The provider still refuses the address, so nothing changed here. */
export class EmailProviderUnavailableError extends Error {}

export type ClientEmailBounce = {
  clientId: string;
  email: string;
  /** When her address bounced; null while email to her goes out. */
  bouncedAt: Date | null;
};

type Dependencies = {
  prisma: PrismaClient;
  digestEmail: (email: string) => Uint8Array;
  providerList: ProviderSuppressionList;
  now: () => Date;
};

type Command = { clientId: string };

const activeBounce = (
  digestEmail: Dependencies['digestEmail'],
  email: string,
) => ({
  emailDigest: toPrismaBytes(digestEmail(email.trim().toLowerCase())),
  // V09-6: who marked an email as unwanted asked for no more; only a bounce
  // may be allowed again.
  reason: EmailSuppressionReason.HARD_BOUNCE,
  resolvedAt: null,
});

const requireAdministrator = (principal: AuthenticatedPrincipal): void => {
  if (
    principal.identity.kind !== 'staff' ||
    principal.identity.role !== 'administrator'
  ) {
    throw new EmailBounceAccessDeniedError('Email bounces are restricted');
  }
};

/**
 * V09-6 (owner, 2026-12-31): the Administrator sees that a Client's address
 * bounced, and allows it again once it works. The suppression is resolved,
 * never erased (ADR-0031), and Resend's own list lets it go first.
 */
export const createClientEmailBounces = ({
  prisma,
  digestEmail,
  providerList,
  now,
}: Dependencies) => {
  const read = async (
    { clientId }: Command,
    principal: AuthenticatedPrincipal,
  ): Promise<ClientEmailBounce> => {
    requireAdministrator(principal);
    const account = await prisma.account.findFirst({
      where: { clientId, deletedAt: null },
      select: { email: true },
    });
    if (account === null) {
      throw new EmailBounceClientNotFoundError('Client not found');
    }
    const bounce = await prisma.emailSuppression.findFirst({
      where: activeBounce(digestEmail, account.email),
      select: { providerOccurredAt: true },
    });
    return {
      clientId,
      email: account.email,
      bouncedAt: bounce?.providerOccurredAt ?? null,
    };
  };

  const allow = async (
    { clientId }: Command,
    principal: AuthenticatedPrincipal,
  ): Promise<ClientEmailBounce> => {
    const bounce = await read({ clientId }, principal);
    if (bounce.bouncedAt === null) return bounce;
    await providerList.remove(bounce.email);
    const actor = auditActorOf(principal);
    const allowedAt = now();
    await prisma.$transaction(async (transaction) => {
      const { count } = await transaction.emailSuppression.updateMany({
        where: activeBounce(digestEmail, bounce.email),
        data: {
          resolvedAt: allowedAt,
          resolvedByAccountId: actor.accountId,
          resolutionReason: 'allowed_by_administrator',
        },
      });
      if (count === 0) return;
      await transaction.auditRecord.create({
        data: {
          actionCode: 'client_email.allowed_after_bounce',
          outcome: AuditOutcome.SUCCEEDED,
          actorKind: AuditActorKind.ACCOUNT,
          actorAccountId: actor.accountId,
          actorRole: actor.role,
          impersonationId: actor.impersonationId,
          targetType: 'client',
          targetId: clientId,
          correlationId: randomUUID(),
          metadata: {},
          occurredAt: allowedAt,
        },
      });
    });
    return { ...bounce, bouncedAt: null };
  };

  return { read, allow };
};

export type ClientEmailBounces = ReturnType<typeof createClientEmailBounces>;
