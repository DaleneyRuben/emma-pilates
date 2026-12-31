import { createHmac, randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { PgBoss } from 'pg-boss';
import { PrismaClient } from '../../src/generated/prisma/client';
import { applyDevelopmentFixtures } from '../../src/development-fixtures/apply-development-fixtures';
import { buildDevelopmentFixtures } from '../../src/development-fixtures/development-fixtures';
import {
  createStaffMember,
  StaffManagementError,
  type StaffManagementDependencies,
} from '../../src/booking/staff/staff-management';
import {
  cancelStaffInvitation,
  correctStaffInvitationEmail,
} from '../../src/booking/staff/staff-invitations';
import { changeStaffContact } from '../../src/booking/staff/staff-contact';
import {
  createPrismaStaffDirectory,
  PrismaStaffManagementUnitOfWork,
} from '../../src/booking/staff/prisma-staff-management';
import type { AuthenticatedPrincipal } from '../../src/system-identity/authentication/resolve-authenticated-principal';
import { AuthenticationLinkCipher } from '../../src/system-identity/security/authentication-link-cipher';
import { authenticationTokens } from '../../src/system-identity/security/authentication-token-service';
import {
  DatabaseTestContext,
  startDatabaseTestContext,
} from './database-test-context';

const digestEmail = (email: string): Buffer =>
  createHmac('sha256', 'test-email-digest-key').update(email).digest();

// WEB-012: the pending Staff invitation's commands against PostgreSQL.
describe('Prisma staff invitations', () => {
  let context: DatabaseTestContext;
  let prisma: PrismaClient;
  let boss: PgBoss;
  let paola: AuthenticatedPrincipal;
  let clock = new Date(Date.now() + 60_000);
  const fixtures = buildDevelopmentFixtures({ today: new Date() });
  const staffId = (key: string) =>
    fixtures.staffMembers.find((member) => member.email.startsWith(`${key}.`))!
      .id;
  const centro = () =>
    fixtures.branches.find((branch) => branch.name === 'Centro')!.id;

  const dependencies = (): StaffManagementDependencies => ({
    unitOfWork: new PrismaStaffManagementUnitOfWork({
      prisma,
      boss,
      digestEmail,
      linkCipher: new AuthenticationLinkCipher(
        'local-test-key',
        Buffer.alloc(32, 7),
      ),
      tokenIssuer: authenticationTokens,
      now: () => clock,
    }),
    now: () => clock,
    newId: randomUUID,
  });

  // Each email lands a minute later, clear of the recipient cooldown.
  const later = () => {
    clock = new Date(clock.getTime() + 61_000);
  };

  const invite = (email: string, phone: string | null = null) =>
    createStaffMember(
      {
        name: 'Lucía Vaca',
        email,
        phone,
        role: 'trainer',
        branchIds: [centro()],
      },
      paola,
      dependencies(),
    );

  beforeAll(async () => {
    context = await startDatabaseTestContext();
    prisma = new PrismaClient({ adapter: new PrismaPg(context.pool) });
    boss = new PgBoss({
      db: {
        executeSql: async (text, values) => {
          const result = await context.pool.query(text, values);
          return { rows: result.rows };
        },
      },
      schema: 'pgboss',
      migrate: false,
    });
    await applyDevelopmentFixtures(prisma, {
      fixtures,
      passwordHash: 'not-a-real-hash',
    });
    const account = await prisma.account.findUniqueOrThrow({
      where: { staffMemberId: staffId('paola') },
      select: { id: true },
    });
    paola = {
      accountId: account.id,
      authenticationSessionId: randomUUID(),
      identity: {
        kind: 'staff',
        staffMemberId: staffId('paola'),
        role: 'administrator',
        branchIds: [],
      },
    };
  });

  afterAll(async () => {
    await prisma?.$disconnect();
    await context?.stop();
  });

  it('moves a pending invitation to a new address and kills the old link', async () => {
    const created = await invite('lucia.vacca@example.com');
    const oldLinks = await prisma.authenticationToken.findMany({
      where: { accountId: created.accountId, purpose: 'ACTIVATION' },
    });
    later();

    const corrected = await correctStaffInvitationEmail(
      { staffMemberId: created.id, email: 'lucia.vaca@example.com' },
      paola,
      dependencies(),
    );

    expect(corrected.email).toBe('lucia.vaca@example.com');
    const tokens = await prisma.authenticationToken.findMany({
      where: { accountId: created.accountId, purpose: 'ACTIVATION' },
    });
    expect(tokens).toHaveLength(oldLinks.length + 1);
    expect(
      tokens.filter(
        (token) => token.invalidatedAt === null && token.usedAt === null,
      ),
    ).toHaveLength(1);
  });

  it('reopens a pending invitation for the same email and refuses a Client’s', async () => {
    const created = await invite('rocio.reopen@example.com');
    later();

    await expect(invite('Rocio.Reopen@example.com')).resolves.toMatchObject({
      id: created.id,
      invitationReopened: true,
    });

    const promise = invite('lucia@example.com');
    await expect(promise).rejects.toBeInstanceOf(StaffManagementError);
    await expect(promise).rejects.toMatchObject({
      code: 'email_belongs_to_client',
    });
  });

  // FIX-030: Camila's phone, typed when she was invited, stays on her row,
  // and inviting her again with a phone fills the one she lacked; both are
  // stored with the implicit +591 (decision §19.20).
  it('keeps the phone of an invitation and of a reopened one', async () => {
    await expect(
      invite('camila.phone@example.com', '70000001'),
    ).resolves.toMatchObject({ phone: '+591 70000001' });

    const first = await invite('camila.later@example.com');
    later();
    await expect(
      invite('camila.later@example.com', '70000002'),
    ).resolves.toMatchObject({
      id: first.id,
      invitationReopened: true,
      phone: '+591 70000002',
    });
  });

  // V12-5: invited before the field existed, the amount typed now was lost.
  it('keeps the amount typed for a pending Nutritionist who had none', async () => {
    const nora = (evaluationPayCentavos?: number) => {
      later();
      return createStaffMember(
        {
          name: 'Nora Vaca',
          email: 'nora.vaca@example.com',
          phone: null,
          role: 'nutritionist',
          branchIds: [centro()],
          evaluationPayCentavos,
        },
        paola,
        dependencies(),
      );
    };
    const { id } = await nora();
    const amounts = async () =>
      (
        await prisma.staffSalary.findMany({
          where: { staffMemberId: id },
          select: { amountCentavos: true },
        })
      ).map(({ amountCentavos }) => amountCentavos);
    expect(await amounts()).toEqual([]);

    await expect(nora(5_000)).resolves.toMatchObject({
      id,
      invitationReopened: true,
    });
    expect(await amounts()).toEqual([5_000]);
    // One she already has stays, as her Role and Branches do.
    await nora(7_000);
    expect(await amounts()).toEqual([5_000]);
  });

  it('cancels a pending invitation by marking its rows removed', async () => {
    const created = await invite('cancel.me@example.com');

    await cancelStaffInvitation(
      { staffMemberId: created.id },
      paola,
      dependencies(),
    );

    await expect(
      prisma.account.findUniqueOrThrow({ where: { id: created.accountId } }),
    ).resolves.toMatchObject({ deletedAt: clock });
    await expect(
      prisma.staffMember.findUniqueOrThrow({ where: { id: created.id } }),
    ).resolves.toMatchObject({ deletedAt: clock });
    await expect(
      prisma.staffBranchAssignment.count({
        where: { staffMemberId: created.id, deletedAt: null },
      }),
    ).resolves.toBe(0);
    await expect(
      prisma.authenticationToken.count({
        where: {
          accountId: created.accountId,
          invalidatedAt: null,
          usedAt: null,
        },
      }),
    ).resolves.toBe(0);
    const page = await createPrismaStaffDirectory(prisma).list({
      page: 1,
      pageSize: 100,
    });
    expect(page.items.map((member) => member.id)).not.toContain(created.id);

    // The address is free again for a new invitation.
    later();
    await expect(invite('cancel.me@example.com')).resolves.toMatchObject({
      status: 'pending',
    });
  });

  // FIX-038: the Administrator corrects an active member's name and gives
  // her back a phone; the audit keeps both values.
  it('changes an active member’s name and phone and audits old and new', async () => {
    const camila = staffId('camila');
    const before = await prisma.staffMember.findUniqueOrThrow({
      where: { id: camila },
      select: { name: true, phone: true },
    });

    const updated = await changeStaffContact(
      { staffMemberId: camila, name: 'Camila Rojas Vaca', phone: '7000 0001' },
      paola,
      dependencies(),
    );

    expect(updated).toMatchObject({
      name: 'Camila Rojas Vaca',
      phone: '+591 70000001',
      status: 'active',
    });
    const audit = await prisma.auditRecord.findFirstOrThrow({
      where: { actionCode: 'staff_member.contact_changed' },
      orderBy: { occurredAt: 'desc' },
    });
    expect(audit).toMatchObject({
      actorAccountId: paola.accountId,
      targetId: updated.accountId,
      metadata: {
        previousName: before.name,
        name: 'Camila Rojas Vaca',
        previousPhone: before.phone ?? '',
        phone: '+591 70000001',
      },
    });
  });
});
