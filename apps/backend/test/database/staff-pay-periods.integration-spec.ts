import { createPrismaStaffPayPeriods } from '../../src/back-office/payroll/prisma-staff-pay-periods';
import { createStaffPayPeriods } from '../../src/back-office/payroll/staff-pay-periods';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import { civil } from './payroll-finance-test-support';
import {
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

// Thursday 17 December 2026, 09:41 in Bolivia.
const thursday = new Date('2026-12-17T13:41:00.000Z');

// AFT-026 (RW-personal-periodo): the Administrator changes an Instructora's
// period; it waits for the period in force and can be replaced before then.
describe('staff pay periods', () => {
  let world: EvaluationTestWorld;
  const danielaId = deterministicId('staff-member:daniela');

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
  });

  afterAll(async () => {
    await world?.stop();
  });

  const periods = (now: Date) =>
    createStaffPayPeriods({
      gateway: createPrismaStaffPayPeriods(world.prisma),
      now: () => now,
    });

  it('waits for the month in force, replaces a waiting change, and audits', async () => {
    const admin = await world.principalOf('paola.mendoza@example.com');
    await periods(thursday).change(
      { staffMemberId: danielaId, period: 'WEEKLY' },
      admin,
    );
    // Monthly in force: December runs out, Monday 4 January starts weekly.
    await expect(
      periods(thursday).read({ staffMemberId: danielaId }, admin),
    ).resolves.toEqual({
      period: 'MONTHLY',
      change: {
        period: 'WEEKLY',
        startsOn: civil('2027-01-04'),
        short: { from: civil('2027-01-01'), until: civil('2027-01-04') },
      },
    });

    await periods(thursday).change(
      { staffMemberId: danielaId, period: 'SEMIMONTHLY' },
      admin,
    );
    await expect(
      periods(thursday).read({ staffMemberId: danielaId }, admin),
    ).resolves.toEqual({
      period: 'MONTHLY',
      change: {
        period: 'SEMIMONTHLY',
        startsOn: civil('2027-01-01'),
        short: null,
      },
    });

    await periods(thursday).change(
      { staffMemberId: danielaId, period: 'MONTHLY' },
      admin,
    );
    await expect(
      periods(thursday).read({ staffMemberId: danielaId }, admin),
    ).resolves.toEqual({ period: 'MONTHLY', change: null });

    const audits = await world.prisma.auditRecord.count({
      where: {
        actionCode: 'staff_member.pay_period_changed',
        targetId: danielaId,
      },
    });
    expect(audits).toBe(3);
  });
});
