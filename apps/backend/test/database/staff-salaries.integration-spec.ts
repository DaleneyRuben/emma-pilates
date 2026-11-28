import { randomUUID } from 'node:crypto';
import { PrismaClient } from '../../src/generated/prisma/client';
import { createPrismaAdapter } from '../../src/database/prisma-adapter';
import { createPrismaStaffSalaries } from '../../src/back-office/payroll/prisma-staff-salaries';
import {
  DatabaseTestContext,
  startDatabaseTestContext,
} from './database-test-context';

const now = new Date('2026-11-28T18:00:00.000Z');
const month = (text: string) => new Date(`${text}-01T00:00:00.000Z`);

// Owner, 2026-11-28 (staff payments, approved migration): a dated history
// per person and kind; a second amount for the same month replaces the first
// and keeps its row.
describe('staff salaries (PostgreSQL)', () => {
  let context: DatabaseTestContext;
  let prisma: PrismaClient;
  let gateway: ReturnType<typeof createPrismaStaffSalaries>;

  beforeAll(async () => {
    context = await startDatabaseTestContext();
    prisma = new PrismaClient({
      adapter: createPrismaAdapter(context.databaseUrl),
    });
    gateway = createPrismaStaffSalaries(prisma);
  });

  afterAll(async () => {
    await prisma?.$disconnect();
    await context?.stop();
  });

  const administrator = async () => {
    const member = await prisma.staffMember.create({
      data: { name: 'Paola', role: 'ADMINISTRATOR' },
    });
    const account = await prisma.account.create({
      data: {
        email: `${randomUUID()}@example.com`,
        staffMemberId: member.id,
        activatedAt: now,
      },
    });
    return {
      accountId: account.id,
      role: 'ADMINISTRATOR' as const,
      impersonationId: null,
    };
  };

  it('keeps one live amount per month, audits it, and reads only live rows', async () => {
    const actor = await administrator();
    const valeria = await prisma.staffMember.create({
      data: { name: 'Valeria Suárez', role: 'ASSISTANT' },
    });
    const set = (amountCentavos: number, from: string) =>
      gateway.replace({
        staffMemberId: valeria.id,
        kind: 'monthly',
        amountCentavos,
        effectiveFrom: month(from),
        actor,
        now,
      });

    await set(280_000, '2026-11');
    await set(300_000, '2026-12');
    await set(310_000, '2026-12');

    await expect(gateway.findRole(valeria.id)).resolves.toBe('ASSISTANT');
    const rows = await gateway.list(valeria.id, 'monthly');
    expect(
      rows.sort(
        (a, b) => a.effectiveFrom.getTime() - b.effectiveFrom.getTime(),
      ),
    ).toEqual([
      { amountCentavos: 280_000, effectiveFrom: month('2026-11') },
      { amountCentavos: 310_000, effectiveFrom: month('2026-12') },
    ]);
    await expect(gateway.list(valeria.id, 'per_evaluation')).resolves.toEqual(
      [],
    );
    await expect(
      prisma.staffSalary.count({ where: { staffMemberId: valeria.id } }),
    ).resolves.toBe(3);
    await expect(
      prisma.auditRecord.findMany({
        where: { actionCode: 'staff_member.salary_set', targetId: valeria.id },
        select: { metadata: true },
        orderBy: { occurredAt: 'asc' },
      }),
    ).resolves.toHaveLength(3);
  });

  it('finds no role for a removed Staff Member', async () => {
    const gone = await prisma.staffMember.create({
      data: { name: 'Sara', role: 'ASSISTANT', deletedAt: now },
    });

    await expect(gateway.findRole(gone.id)).resolves.toBeNull();
    await expect(gateway.findRole(randomUUID())).resolves.toBeNull();
  });
});
