import { randomUUID } from 'node:crypto';
import { coordinatorMonthFacts } from '../../src/back-office/payroll/coordinator-pay-facts';
import { createPrismaPayStatements } from '../../src/back-office/payroll/prisma-pay-statements';
import { salariedMonthFacts } from '../../src/back-office/payroll/salaried-pay-facts';
import { trainerMonthFacts } from '../../src/back-office/payroll/trainer-pay-facts';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import {
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';
import { civil, payrollFixtures } from './payroll-finance-test-support';
import { readySalaryReceiptId } from './salary-receipt-test-support';
import { taughtClassOn } from './taught-class-support';

type Role = 'TRAINER' | 'COORDINATOR' | 'ASSISTANT' | 'NUTRITIONIST';

// Audit V03-02 and V03-03: each Role pays for the days she had it.
describe('pay when a Staff Member changes Role', () => {
  let world: EvaluationTestWorld;
  const administrator = () => world.principalOf('paola.mendoza@example.com');
  const { newClient, sell } = payrollFixtures(() => world, administrator);
  /** 10:00 in La Paz. */
  const at = (day: string) => new Date(`${day}T14:00:00.000Z`);

  beforeEach(async () => {
    world = await startEvaluationTestWorld();
  });
  afterEach(async () => {
    await world?.stop();
  });

  const statements = (now: Date) =>
    createPrismaPayStatements(world.prisma, {
      now: () => now,
      factsOfMonth: (from, until, id) =>
        trainerMonthFacts(world.prisma, from, until, id),
      coordinatorFactsOfMonth: (from, until) =>
        coordinatorMonthFacts(world.prisma, from, until),
      salariedFactsOfMonth: (from, until) =>
        salariedMonthFacts(world.prisma, from, until, now),
    });
  // Last month and this one, as the worker does.
  const hourlyJob = async (now: Date) => {
    const month = (back: number) =>
      new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - back, 1));
    await statements(now).draftMonth(month(1));
    await statements(now).draftMonth(month(0));
  };
  const hire = async (role: Role, on: string, baseFrom?: string) => {
    const { id } = await world.prisma.staffMember.create({
      data: {
        name: 'Andrea Prueba',
        role,
        createdAt: at(on),
        account: {
          create: { email: `${randomUUID()}@example.com`, activatedAt: at(on) },
        },
      },
      select: { id: true },
    });
    if (baseFrom !== undefined) await setBase(id, baseFrom);
    return id;
  };
  const setBase = (staffMemberId: string, from: string) =>
    world.prisma.staffSalary.create({
      data: {
        staffMemberId,
        kind: 'MONTHLY',
        amountCentavos: 350_000,
        effectiveFrom: civil(from),
      },
    });
  // What changeStaffRole leaves: the Role and its audit.
  const change = async (staffMemberId: string, role: Role, on: string) => {
    const { role: previous, account } =
      await world.prisma.staffMember.findUniqueOrThrow({
        where: { id: staffMemberId },
        select: { role: true, account: { select: { id: true } } },
      });
    await world.prisma.staffMember.update({
      where: { id: staffMemberId },
      data: { role },
    });
    await world.prisma.auditRecord.create({
      data: {
        actionCode: 'staff_member.role_changed',
        outcome: 'SUCCEEDED',
        actorKind: 'ACCOUNT',
        actorAccountId: (await administrator()).accountId,
        actorRole: 'ADMINISTRATOR',
        targetType: 'account',
        targetId: account!.id,
        correlationId: randomUUID(),
        occurredAt: at(on),
        metadata: {
          previousRole: previous.toLowerCase(),
          role: role.toLowerCase(),
        },
      },
    });
  };
  const live = async (staffMemberId: string) =>
    (
      await world.prisma.payStatement.findMany({
        where: { staffMemberId, deletedAt: null },
        orderBy: { periodStart: 'asc' },
        include: {
          lines: { where: { deletedAt: null }, orderBy: { position: 'asc' } },
        },
      })
    ).map((row) => ({
      id: row.id,
      from: row.periodStart.toISOString().slice(0, 10),
      until: row.periodEnd.toISOString().slice(0, 10),
      lines: row.lines.map((line) => `${line.kind} ${line.amountCentavos}`),
    }));
  const twoClasses = ['CLASS 6500', 'CLASS 6500'];

  it.each(['ASSISTANT', 'COORDINATOR', 'NUTRITIONIST'] as const)(
    'keeps the classes a Trainer gave before she became %s',
    async (role) => {
      const id = await hire('TRAINER', '2026-11-02');
      await taughtClassOn(world, id, '2027-01-05');
      await taughtClassOn(world, id, '2027-01-07');
      await hourlyJob(at('2027-01-08'));
      expect(await live(id)).toEqual([
        expect.objectContaining({ until: '2027-02-01', lines: twoClasses }),
      ]);

      await change(id, role, '2027-01-08');
      if (role !== 'NUTRITIONIST') await setBase(id, '2027-01-01');
      await hourlyJob(at('2027-01-09'));

      // Up to the day she changed. No rule says what a month shared by two
      // Roles pays of the new base, so none is drafted.
      const [kept, ...others] = await live(id);
      expect(others).toEqual([]);
      expect(kept).toMatchObject({
        from: '2027-01-01',
        until: '2027-01-09',
        lines: twoClasses,
      });
      // The next hour, and the Administrator's own drafts, leave it alone.
      await hourlyJob(at('2027-01-10'));
      const admin = await administrator();
      await statements(at('2027-01-10')).draftPeriodAsAdministrator(
        { from: civil('2027-01-01'), until: civil('2027-02-01') },
        admin,
      );
      expect(await live(id)).toEqual([kept]);

      const paid = await statements(at('2027-01-10')).approveStatement(
        {
          statementId: kept.id,
          receiptImageAssetId: await readySalaryReceiptId(
            world.prisma,
            admin.accountId,
          ),
        },
        admin,
      );
      expect(paid).toMatchObject({ state: 'approved', totalCentavos: 13_000 });
    },
  );

  it('pays her new Role whole from the next month, and her month before as a Trainer', async () => {
    const id = await hire('TRAINER', '2026-11-02');
    await taughtClassOn(world, id, '2026-12-15');
    await hourlyJob(at('2026-12-16'));
    await change(id, 'ASSISTANT', '2027-01-02');
    // The same base from before, by mistake or not, takes no class away.
    await setBase(id, '2026-12-01');
    await hourlyJob(at('2027-01-03'));

    expect(await live(id)).toEqual([
      expect.objectContaining({
        from: '2026-12-01',
        until: '2027-01-01',
        lines: ['CLASS 6500'],
      }),
      expect.objectContaining({
        from: '2027-01-01',
        until: '2027-02-01',
        lines: ['BASE 350000'],
      }),
    ]);
  });

  it('counts a Coordinator’s commissions from the day she began', async () => {
    const carolina = deterministicId('staff-member:carolina');
    const id = await hire('COORDINATOR', '2027-01-04', '2027-01-01');
    for (const [name, day] of [
      ['Clienta de diciembre', '2026-12-10'],
      ['Clienta de antes', '2027-01-03'],
      ['Clienta suya', '2027-01-04'],
    ]) {
      await sell({
        clientId: await newClient(name),
        decidedAt: at(day),
        startsOn: civil(day),
      });
    }
    await hourlyJob(at('2027-01-08'));

    expect((await live(carolina)).map(({ lines }) => lines)).toEqual([
      ['BASE 350000', 'NEW_CLIENT 5000'],
      ['BASE 350000', 'NEW_CLIENT 5000', 'NEW_CLIENT 5000'],
    ]);
    expect(await live(id)).toEqual([
      expect.objectContaining({
        from: '2027-01-01',
        lines: ['BASE 350000', 'NEW_CLIENT 5000'],
      }),
    ]);
  });

  it('keeps the month an Assistant worked before she became Coordinator', async () => {
    const id = await hire('ASSISTANT', '2026-11-02', '2026-11-01');
    await hourlyJob(at('2026-12-20'));
    await change(id, 'COORDINATOR', '2027-01-04');
    await sell({
      clientId: await newClient('Clienta de diciembre'),
      decidedAt: at('2026-12-10'),
      startsOn: civil('2026-12-10'),
    });
    await hourlyJob(at('2027-01-08'));

    const december = (await live(id)).filter(
      (row) => row.from === '2026-12-01',
    );
    expect(december.map(({ lines }) => lines)).toEqual([['BASE 350000']]);
  });
});
