import { createPrismaStaffPay } from '../../src/back-office/payroll/staff-pay';
import { draftEvaluationsLeftOut } from '../../src/back-office/payroll/evaluations-left-out';
import { createPrismaStaffSalaries } from '../../src/back-office/payroll/prisma-staff-salaries';
import { createStaffSalaries } from '../../src/back-office/payroll/staff-salaries';
import { auditActorOf } from '../../src/system-identity/authentication/audit-actor';
import type { AuthenticatedPrincipal } from '../../src/system-identity/authentication/resolve-authenticated-principal';
import {
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';
import {
  evaluationWithGabriela,
  gabrielaId,
} from './nutritionist-evaluation-support';

const month = (text: string) => new Date(`${text}-01T00:00:00.000Z`);
// Monday 4 January 2027, 09:00 in Bolivia.
const now = new Date('2027-01-04T13:00:00.000Z');

// V12-5 A (owner, 2026-12-30): a Nutritionist invited without an amount held
// Evaluations in December, and in January nobody saw it nor could set it.
describe('a Nutritionist without her pay per Evaluation', () => {
  let world: EvaluationTestWorld;
  let admin: AuthenticatedPrincipal;

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
    admin = await world.principalOf('paola.mendoza@example.com');
  });

  beforeEach(async () => {
    await world.prisma.staffSalary.updateMany({
      where: { staffMemberId: gabrielaId, deletedAt: null },
      data: { deletedAt: now },
    });
  });

  afterAll(async () => {
    await world?.stop();
  });

  const salaries = () =>
    createStaffSalaries({
      gateway: createPrismaStaffSalaries(world.prisma),
      now: () => now,
    });
  const set = (effectiveFrom: string, amountCentavos = 5_000) =>
    salaries().set(
      { staffMemberId: gabrielaId, amountCentavos, effectiveFrom },
      admin,
    );
  const pay = (of: string) =>
    createPrismaStaffPay(world.prisma, { now: () => now }).readStaffPay(
      { month: month(of) },
      admin,
    );
  const owedSince = async () =>
    (await salaries().read({ staffMemberId: gabrielaId }, admin)).owedSince;

  it('says so until her amount is set from the month she held them, and then owes them', async () => {
    await expect(pay('2027-01')).resolves.toMatchObject({ withoutAmount: [] });
    await expect(owedSince()).resolves.toBeNull();

    const first = await evaluationWithGabriela(
      world,
      new Date('2026-12-10T14:00:00.000Z'),
    );
    const second = await evaluationWithGabriela(
      world,
      new Date('2026-12-17T14:00:00.000Z'),
      'Mariana Peña',
    );
    // Still ahead: nothing is owed for it yet.
    await evaluationWithGabriela(world, new Date('2027-01-20T14:00:00.000Z'));

    const missing = [
      expect.objectContaining({
        staffMemberId: gabrielaId,
        month: null,
      }) as unknown,
    ];
    expect((await pay('2027-01')).withoutAmount).toEqual(missing);
    expect((await pay('2026-12')).withoutAmount).toEqual(missing);
    expect((await pay('2026-11')).withoutAmount).toEqual([]);
    await expect(owedSince()).resolves.toEqual(month('2026-12'));

    await expect(set('2026-11')).rejects.toMatchObject({
      code: 'staff_salary_month_past',
    });
    await set('2026-12');

    const after = await pay('2027-01');
    expect(after.withoutAmount).toEqual([]);
    expect(
      after.rows
        .filter((row) => row.statement.staffMemberId === gabrielaId)
        .map((row) => [row.statement.evaluationId, row.statement.totalCentavos])
        .sort(),
    ).toEqual(
      [
        [first.id, 5_000],
        [second.id, 5_000],
      ].sort(),
    );
    await expect(owedSince()).resolves.toBeNull();
    // Her December amount is settled: another one starts this month or later.
    await expect(set('2026-12', 6_000)).rejects.toMatchObject({
      code: 'staff_salary_month_past',
    });
  });

  it('keeps asking for the months before an amount that started too late', async () => {
    await set('2027-01', 6_000);

    // She has an amount: what is missing is that month's.
    expect((await pay('2027-01')).withoutAmount).toMatchObject([
      { staffMemberId: gabrielaId, month: month('2026-12') },
    ]);
    await expect(owedSince()).resolves.toEqual(month('2026-12'));
    await set('2026-12');
    expect((await pay('2027-01')).withoutAmount).toEqual([]);
  });

  it('is owed later what was left without a statement when her amount was saved', async () => {
    const { id } = await evaluationWithGabriela(
      world,
      new Date('2026-10-14T14:00:00.000Z'),
      'Rosa Choque',
    );
    // The amount was kept and the process ended before drafting.
    await createPrismaStaffSalaries(world.prisma).replace({
      staffMemberId: gabrielaId,
      kind: 'per_evaluation',
      amountCentavos: 5_000,
      effectiveFrom: month('2026-10'),
      actor: auditActorOf(admin),
      now,
    });
    const owed = () =>
      world.prisma.payStatement.count({
        where: { evaluationId: id, deletedAt: null, state: 'DRAFT' },
      });
    await expect(owed()).resolves.toBe(0);

    await draftEvaluationsLeftOut(world.prisma, now);
    await expect(owed()).resolves.toBe(1);
    await draftEvaluationsLeftOut(world.prisma, now);
    await expect(owed()).resolves.toBe(1);
  });
});
