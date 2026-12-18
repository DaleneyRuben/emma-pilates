import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import {
  createStaffPayPeriods,
  type StaffPayPeriodGateway,
} from './staff-pay-periods';

const day = (text: string) => new Date(`${text}T00:00:00.000Z`);
// Thursday 17 December 2026, 09:41 in Bolivia.
const now = new Date('2026-12-17T13:41:00.000Z');

const principal = (
  role: 'administrator' | 'coordinator' = 'administrator',
): AuthenticatedPrincipal => ({
  accountId: 'admin-account',
  authenticationSessionId: 'session',
  identity: { kind: 'staff', staffMemberId: 'admin', role, branchIds: [] },
});

const gatewayWith = (
  role: string | null,
  rows: Awaited<ReturnType<StaffPayPeriodGateway['list']>>,
): jest.Mocked<StaffPayPeriodGateway> => ({
  findRole: jest.fn().mockResolvedValue(role),
  list: jest.fn().mockResolvedValue(rows),
  change: jest.fn().mockResolvedValue(undefined),
});

const codeOf = (work: Promise<unknown>) =>
  work.then(
    () => 'resolved',
    (error: { code?: string }) => error.code,
  );

// AFT-026 (follow-up 339a, RW-personal-periodo): the Administrator changes
// an Instructora's period on her web profile; it starts once the period in
// force runs out, and the days between are paid apart.
describe('staff pay periods', () => {
  const weekly = [
    {
      period: 'WEEKLY' as const,
      effectiveFrom: day('2026-12-07'),
      createdAt: new Date('2026-11-20T15:00:00.000Z'),
    },
  ];

  it('reads the period in force and no change', async () => {
    const periods = createStaffPayPeriods({
      gateway: gatewayWith('TRAINER', weekly),
      now: () => now,
    });
    await expect(
      periods.read({ staffMemberId: 'daniela' }, principal()),
    ).resolves.toEqual({ period: 'WEEKLY', change: null });
  });

  it('starts quincenal on Friday 1 January, 21-31 December paid apart', async () => {
    const gateway = gatewayWith('TRAINER', weekly);
    const periods = createStaffPayPeriods({ gateway, now: () => now });
    await periods.change(
      { staffMemberId: 'daniela', period: 'SEMIMONTHLY' },
      principal(),
    );
    expect(gateway.change).toHaveBeenCalledWith(
      expect.objectContaining({
        staffMemberId: 'daniela',
        period: 'SEMIMONTHLY',
        effectiveFrom: day('2027-01-01'),
        now,
      }),
    );
  });

  it('reads a change waiting to start with its short period', async () => {
    const periods = createStaffPayPeriods({
      gateway: gatewayWith('TRAINER', [
        ...weekly,
        {
          period: 'SEMIMONTHLY',
          effectiveFrom: day('2027-01-01'),
          createdAt: now,
        },
      ]),
      now: () => now,
    });
    await expect(
      periods.read({ staffMemberId: 'daniela' }, principal()),
    ).resolves.toEqual({
      period: 'WEEKLY',
      change: {
        period: 'SEMIMONTHLY',
        startsOn: day('2027-01-01'),
        short: { from: day('2026-12-21'), until: day('2027-01-01') },
      },
    });
  });

  it('only withdraws a waiting change when the period in force is picked again', async () => {
    const gateway = gatewayWith('TRAINER', [
      ...weekly,
      {
        period: 'SEMIMONTHLY',
        effectiveFrom: day('2027-01-01'),
        createdAt: now,
      },
    ]);
    const periods = createStaffPayPeriods({ gateway, now: () => now });
    await periods.change(
      { staffMemberId: 'daniela', period: 'WEEKLY' },
      principal(),
    );
    expect(gateway.change).toHaveBeenCalledWith(
      expect.objectContaining({ period: null }),
    );
  });

  it('refuses other roles, the Coordinator, and an unknown Staff Member', async () => {
    const make = (role: string | null) =>
      createStaffPayPeriods({ gateway: gatewayWith(role, []), now: () => now });
    await expect(
      codeOf(
        make('COORDINATOR').change(
          { staffMemberId: 'paula', period: 'WEEKLY' },
          principal(),
        ),
      ),
    ).resolves.toBe('staff_pay_period_not_applicable');
    await expect(
      codeOf(
        make('TRAINER').read(
          { staffMemberId: 'daniela' },
          principal('coordinator'),
        ),
      ),
    ).resolves.toBe('back_office_access_denied');
    await expect(
      codeOf(make(null).read({ staffMemberId: 'nobody' }, principal())),
    ).resolves.toBe('staff_member_not_found');
  });
});
