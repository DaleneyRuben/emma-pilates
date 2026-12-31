import { randomUUID } from 'node:crypto';
import { changeOwnReferralCode } from '../../src/booking/acquisition/own-referral-code';
import { createPrismaOwnReferralCodeStore } from '../../src/booking/acquisition/prisma-own-referral-code-store';
import { createPrismaPaymentCommands } from '../../src/booking/payments/prisma-payment-commands';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import type { AuthenticatedPrincipal } from '../../src/system-identity/authentication/resolve-authenticated-principal';
import { triageFeedback } from '../../src/system-identity/feedback/feedback';
import { createPrismaFeedbackStore } from '../../src/system-identity/feedback/prisma-feedback-store';
import {
  closureNow,
  startClosureWorld,
  type ClosureWorld,
} from './account-closure-test-support';
import { impersonating, openImpersonation } from './impersonation-test-support';

const now = closureNow;
const clock = { now: () => now };

describe('who the audit names for a pause, a code or a comment', () => {
  let world: ClosureWorld;
  beforeAll(async () => {
    world = await startClosureWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });
  const payments = () => createPrismaPaymentCommands(world.prisma, clock);
  const ask = async (name: string) => {
    const client = await world.newClient(name);
    const { id } = await payments().requestFreeze(
      {
        subscriptionId: client.subscriptionId,
        startsOn: '2026-09-28',
        endsOn: '2026-10-05',
        reason: 'Viaje',
      },
      client.principal,
    );
    return { client, id };
  };

  describe('viewing as a colleague', () => {
    const viewingAs = async (staff: AuthenticatedPrincipal) => {
      const impersonation = await openImpersonation(world.prisma, {
        administratorAccountId: world.administrator.accountId,
        staffMemberId: (staff.identity as { staffMemberId: string })
          .staffMemberId,
        now,
      });
      return {
        principal: impersonating(staff, impersonation),
        administrator: {
          actorAccountId: world.administrator.accountId,
          actorRole: 'ADMINISTRATOR',
          impersonationId: impersonation.id,
        },
      };
    };
    const actorOf = (actionCode: string, targetId: string) =>
      world.prisma.auditRecord.findFirstOrThrow({
        where: { actionCode, targetId },
        select: {
          actorAccountId: true,
          actorRole: true,
          impersonationId: true,
        },
      });
    const carolina = () => world.principalOf('carolina.rivas@example.com');
    const refuse = (freezeId: string, principal: AuthenticatedPrincipal) =>
      payments().decideFreeze(
        { freezeId, decision: 'refused', refusalReason: 'Fuera de plazo' },
        principal,
      );
    const comment = async () => {
      const lucia = await world.principalOf('lucia@example.com');
      return (
        await world.prisma.feedback.create({
          data: {
            id: randomUUID(),
            accountId: lucia.accountId,
            app: 'CLIENT',
            senderRole: 'client',
            type: 'PROBLEM',
            text: 'No puedo ver mis reservas de mañana.',
            appVersion: '1.1.0',
            appBuild: '12',
            platform: 'IOS',
            osVersion: '26.2',
            createdAt: now,
          },
          select: { id: true },
        })
      ).id;
    };
    const triage = (feedbackId: string, principal: AuthenticatedPrincipal) =>
      triageFeedback(
        { feedbackId, status: 'reviewed', changeNote: null },
        principal,
        {
          store: createPrismaFeedbackStore(world.prisma, {
            recordNotification,
          }),
          now: () => now,
          newId: () => '',
        },
      );

    it('the Administrator refusing a pause is named as such', async () => {
      const { id } = await ask('Control');
      await refuse(id, world.administrator);
      await expect(actorOf('freeze.refused', id)).resolves.toEqual({
        actorAccountId: world.administrator.accountId,
        actorRole: 'ADMINISTRATOR',
        impersonationId: null,
      });
    });

    it('pause: refused by the Coordinator, it says her role', async () => {
      const { id } = await ask('Coordinadora');
      const principal = await carolina();
      await refuse(id, principal);
      await expect(actorOf('freeze.refused', id)).resolves.toEqual({
        actorAccountId: principal.accountId,
        actorRole: 'COORDINATOR',
        impersonationId: null,
      });
    });

    it('pause: refused while viewing as the Coordinator, it names the Administrator', async () => {
      const { id } = await ask('Viendo como');
      const view = await viewingAs(await carolina());
      await refuse(id, view.principal);
      await expect(actorOf('freeze.refused', id)).resolves.toEqual(
        view.administrator,
      );
    });

    it('referral code: changed while viewing as a Trainer, it names the Administrator', async () => {
      const emma = await world.principalOf('emma.vargas@example.com');
      const view = await viewingAs(emma);
      await changeOwnReferralCode({ referralCode: 'LIRIO27' }, view.principal, {
        store: createPrismaOwnReferralCodeStore(world.prisma),
        now: () => now,
      });
      await expect(
        actorOf(
          'staff_member.referral_code_changed',
          (emma.identity as { staffMemberId: string }).staffMemberId,
        ),
      ).resolves.toEqual(view.administrator);
    });

    it('comment: triaged while viewing as the Coordinator, it names the Administrator', async () => {
      const id = await comment();
      const view = await viewingAs(await carolina());
      await triage(id, view.principal);
      await expect(actorOf('feedback.triaged', id)).resolves.toEqual(
        view.administrator,
      );
    });

    it('comment: triaged by the Coordinator, it says her role', async () => {
      const id = await comment();
      const principal = await carolina();
      await triage(id, principal);
      await expect(actorOf('feedback.triaged', id)).resolves.toEqual({
        actorAccountId: principal.accountId,
        actorRole: 'COORDINATOR',
        impersonationId: null,
      });
    });
  });
});
