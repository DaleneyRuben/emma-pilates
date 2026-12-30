import { createHmac, randomUUID } from 'node:crypto';
import { PgBoss } from 'pg-boss';
import type { AuthenticatedPrincipal } from '../../src/system-identity/authentication/resolve-authenticated-principal';
import {
  cancelClientInvitation,
  inviteClient,
  type ClientInvitationDependencies,
} from '../../src/system-identity/invitations/client-invitations';
import { PrismaClientInvitationUnitOfWork } from '../../src/system-identity/invitations/prisma-client-invitation-unit-of-work';
import { AuthenticationLinkCipher } from '../../src/system-identity/security/authentication-link-cipher';
import { authenticationTokens } from '../../src/system-identity/security/authentication-token-service';
import {
  codeOf,
  fixtures,
  hour,
  plan,
  startPaymentWorld,
  type PaymentWorld,
} from './payment-lifecycle-test-support';

const branchId = fixtures.branches.find((b) => b.name === 'Centro')!.id;

// The desk's sale may stay open while somebody else cancels the invitation.
describe('selling to a Client whose invitation was cancelled', () => {
  let world: PaymentWorld;
  let assistant: AuthenticatedPrincipal;
  const now = new Date(Date.now() + hour);

  beforeAll(async () => {
    world = await startPaymentWorld();
    assistant = await world.staffPrincipal('camila.rojas@example.com');
  });
  afterAll(async () => {
    await world?.stop();
  });

  const invitations = (): ClientInvitationDependencies => ({
    unitOfWork: new PrismaClientInvitationUnitOfWork({
      prisma: world.prisma,
      boss: new PgBoss({
        db: {
          executeSql: async (text, values) => ({
            rows: (await world.pool.query(text, values)).rows,
          }),
        },
        schema: 'pgboss',
        migrate: false,
      }),
      digestEmail: (email: string) =>
        createHmac('sha256', 'test-email-digest-key').update(email).digest(),
      now: () => now,
    }),
    tokenIssuer: authenticationTokens,
    linkCipher: new AuthenticationLinkCipher(
      'local-test-key',
      Buffer.alloc(32, 7),
    ),
    now: () => now,
    newId: randomUUID,
  });
  const invite = () =>
    inviteClient(
      {
        name: 'Rosa Prueba',
        email: `rosa-${randomUUID()}@example.com`,
        phone: '+591 70000000',
      },
      assistant,
      invitations(),
    );
  const commands = () => world.commands(new Date(now.getTime() + 60_000));
  const cash = (clientId: string) =>
    commands().recordCashPayment(
      { clientId, planId: plan.id, branchId },
      assistant,
      randomUUID(),
    );
  const qr = async (clientId: string) => {
    const receipt = await world.readyReceipt(assistant.accountId);
    return commands().recordFrontDeskTransfer(
      { clientId, planId: plan.id, branchId, imageAssetId: receipt.id },
      assistant,
      randomUUID(),
    );
  };

  it.each([
    ['cash', cash],
    ['QR', qr],
  ])('refuses a %s sale and records no Payment', async (_, sell) => {
    const { clientId } = await invite();
    await cancelClientInvitation({ clientId }, assistant, invitations());

    await expect(codeOf(sell(clientId))).resolves.toBe('client_not_found');
    await expect(
      world.prisma.payment.count({ where: { clientId } }),
    ).resolves.toBe(0);
  });

  it.each([
    ['cash', cash],
    ['QR', qr],
  ])('takes a %s sale while the invitation stands', async (_, sell) => {
    const { clientId } = await invite();

    await expect(codeOf(sell(clientId))).resolves.toBe('resolved');
  });
});
