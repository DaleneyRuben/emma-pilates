import { retrySerializable } from '../../database/retry-serializable';
import { randomUUID } from 'node:crypto';
import type { PrismaClient } from '../../generated/prisma/client';
import { AuditActorKind, AuditOutcome } from '../../generated/prisma/enums';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import {
  AdministrationError,
  requireOperations,
} from '../administration/administration-errors';
import { parseUuid } from '../booking.dto';

export const contactOutcomes = [
  'responded',
  'no_answer',
  'will_renew',
  'not_interested',
  'will_book',
] as const;
export type ContactOutcome = (typeof contactOutcomes)[number];

export type ClientContactView = {
  contactId: string;
  outcome: ContactOutcome;
  note: string | null;
  contactedAt: Date;
  contactedByName: string | null;
};

const invalid = () => new AdministrationError('contact_invalid');

export const parseContact = (input: {
  outcome?: unknown;
  note?: unknown;
  contactAlertId?: unknown;
}): {
  outcome: ContactOutcome;
  note: string | null;
  contactAlertId: string | null;
} => {
  const outcome = contactOutcomes.find((value) => value === input.outcome);
  if (outcome === undefined) throw invalid();
  if (
    input.note !== undefined &&
    input.note !== null &&
    typeof input.note !== 'string'
  ) {
    throw invalid();
  }
  const note = typeof input.note === 'string' ? input.note.trim() : '';
  if (note.length > 500) throw invalid();
  let contactAlertId: string | null = null;
  if (input.contactAlertId !== undefined && input.contactAlertId !== null) {
    contactAlertId =
      typeof input.contactAlertId === 'string'
        ? parseUuid(input.contactAlertId)
        : null;
    if (contactAlertId === null) throw invalid();
  }
  return { outcome, note: note === '' ? null : note, contactAlertId };
};

const outcomeOf = (value: string): ContactOutcome =>
  contactOutcomes.find((outcome) => outcome === value) ?? 'responded';

// Staff usability 4.1/4.2 (owner, 2026-12-09): contacts are logged by hand,
// from an alert in «Para contactar» or from the Client's file. Logging one
// still marks her open alerts contacted, so older builds see them so.
// «Deshacer» soft-deletes it and reopens what it marked.
export const createPrismaClientContacts = (
  prisma: PrismaClient,
  now: () => Date = () => new Date(),
) => ({
  log: async (
    clientId: string,
    input: { outcome?: unknown; note?: unknown; contactAlertId?: unknown },
    principal: AuthenticatedPrincipal,
  ): Promise<ClientContactView> => {
    const actor = requireOperations(principal);
    const contact = parseContact(input);
    const instant = now();
    // Serializable: two «Anotar» at once, or the alert job reopening an
    // alert during an undo, must not both commit.
    return retrySerializable(() =>
      prisma.$transaction(
        async (transaction) => {
          const client = await transaction.client.findFirst({
            where: { id: clientId, deletedAt: null },
            select: { id: true },
          });
          if (client === null)
            throw new AdministrationError('client_not_found');
          const open = await transaction.contactAlert.findMany({
            where: { clientId, contactedAt: null, deletedAt: null },
            orderBy: [{ openedAt: 'asc' }, { id: 'asc' }],
            select: { id: true, reason: true },
          });
          if (
            contact.contactAlertId !== null &&
            !open.some((alert) => alert.id === contact.contactAlertId)
          ) {
            throw new AdministrationError('contact_alert_not_found');
          }
          await transaction.contactAlert.updateMany({
            where: { id: { in: open.map((alert) => alert.id) } },
            data: {
              contactedAt: instant,
              contactedByAccountId: actor.accountId,
            },
          });
          const row = await transaction.clientContact.create({
            data: {
              clientId,
              contactAlertId: contact.contactAlertId ?? open[0]?.id ?? null,
              outcome: contact.outcome,
              note: contact.note,
              contactedByAccountId: actor.accountId,
              contactedAt: instant,
            },
            select: { id: true },
          });
          await transaction.auditRecord.create({
            data: {
              actionCode: 'client_contact.logged',
              outcome: AuditOutcome.SUCCEEDED,
              actorKind: AuditActorKind.ACCOUNT,
              actorAccountId: actor.audit.accountId,
              actorRole: actor.audit.role,
              impersonationId: actor.audit.impersonationId,
              targetType: 'client',
              targetId: clientId,
              correlationId: randomUUID(),
              occurredAt: instant,
              metadata: {
                contactId: row.id,
                outcome: contact.outcome,
                alerts: open.length,
              },
            },
          });
          return {
            contactId: row.id,
            outcome: contact.outcome,
            note: contact.note,
            contactedAt: instant,
            contactedByName: null,
          };
        },
        { isolationLevel: 'Serializable' },
      ),
    );
  },

  list: async (
    clientId: string,
    principal: AuthenticatedPrincipal,
  ): Promise<ClientContactView[]> => {
    requireOperations(principal);
    const rows = await prisma.clientContact.findMany({
      where: { clientId, deletedAt: null },
      orderBy: [{ contactedAt: 'desc' }, { id: 'asc' }],
      take: 50,
      select: {
        id: true,
        outcome: true,
        note: true,
        contactedAt: true,
        contactedByAccount: {
          select: { staffMember: { select: { name: true } } },
        },
      },
    });
    return rows.map((row) => ({
      contactId: row.id,
      outcome: outcomeOf(row.outcome),
      note: row.note,
      contactedAt: row.contactedAt,
      contactedByName: row.contactedByAccount.staffMember?.name ?? null,
    }));
  },

  undo: async (
    clientId: string,
    contactId: string,
    principal: AuthenticatedPrincipal,
  ): Promise<void> => {
    const actor = requireOperations(principal);
    const instant = now();
    // Serializable: two «Anotar» at once, or the alert job reopening an
    // alert during an undo, must not both commit.
    return retrySerializable(() =>
      prisma.$transaction(
        async (transaction) => {
          const row = await transaction.clientContact.findFirst({
            where: { id: contactId, clientId },
            select: {
              id: true,
              deletedAt: true,
              contactedAt: true,
              contactedByAccountId: true,
            },
          });
          if (row === null) {
            throw new AdministrationError('client_contact_not_found');
          }
          if (row.deletedAt !== null) return;
          await transaction.clientContact.update({
            where: { id: row.id },
            data: { deletedAt: instant },
          });
          // The alerts this contact marked come back, unless one of the same
          // reason opened since.
          const marked = await transaction.contactAlert.findMany({
            where: {
              clientId,
              deletedAt: null,
              contactedAt: row.contactedAt,
              contactedByAccountId: row.contactedByAccountId,
            },
            select: { id: true, reason: true },
          });
          for (const alert of marked) {
            const reopened = await transaction.contactAlert.findFirst({
              where: {
                clientId,
                reason: alert.reason,
                contactedAt: null,
                deletedAt: null,
              },
              select: { id: true },
            });
            if (reopened !== null) continue;
            await transaction.contactAlert.update({
              where: { id: alert.id },
              data: { contactedAt: null, contactedByAccountId: null },
            });
          }
          await transaction.auditRecord.create({
            data: {
              actionCode: 'client_contact.undone',
              outcome: AuditOutcome.SUCCEEDED,
              actorKind: AuditActorKind.ACCOUNT,
              actorAccountId: actor.audit.accountId,
              actorRole: actor.audit.role,
              impersonationId: actor.audit.impersonationId,
              targetType: 'client',
              targetId: clientId,
              correlationId: randomUUID(),
              occurredAt: instant,
              metadata: { contactId: row.id },
            },
          });
        },
        { isolationLevel: 'Serializable' },
      ),
    );
  },
});

export type ClientContacts = ReturnType<typeof createPrismaClientContacts>;
