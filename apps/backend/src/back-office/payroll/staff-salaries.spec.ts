import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { BackOfficeError } from '../back-office-errors';
import {
  createStaffSalaries,
  salaryInForce,
  type StaffSalaryGateway,
  type StaffSalaryRow,
} from './staff-salaries';

const staff = (
  role: 'administrator' | 'coordinator',
  accountId = `account-${role}`,
): AuthenticatedPrincipal =>
  ({
    accountId,
    identity: { kind: 'staff', role, staffMemberId: `staff-${role}` },
  }) as unknown as AuthenticatedPrincipal;

// 2026-11-28 14:00 in La Paz.
const now = new Date('2026-11-28T18:00:00.000Z');
const month = (text: string) => new Date(`${text}-01T00:00:00.000Z`);

const row = (from: string, amountCentavos: number): StaffSalaryRow => ({
  amountCentavos,
  effectiveFrom: month(from),
});

const gatewayWith = (
  role: string | null,
  rows: StaffSalaryRow[] = [],
): jest.Mocked<StaffSalaryGateway> => ({
  findRole: jest.fn().mockResolvedValue(role),
  list: jest.fn().mockResolvedValue(rows),
  unpaidEvaluations: jest.fn().mockResolvedValue([]),
  draftEvaluations: jest.fn().mockResolvedValue(undefined),
  replace: jest.fn().mockResolvedValue(undefined),
});

const salaries = (gateway: StaffSalaryGateway) =>
  createStaffSalaries({ gateway, now: () => now });

// Owner, 2026-11-28 (staff payments, Cambio 8): the Administrator sets an
// Assistant's monthly salary, a Coordinator's base and a Nutritionist's pay
// per Evaluation from a month on; the months before keep their amount.
describe('staff salaries', () => {
  it('reads the history newest first, each with the month it ended', async () => {
    const gateway = gatewayWith('ASSISTANT', [
      row('2026-08', 260_000),
      row('2026-11', 280_000),
    ]);

    await expect(
      salaries(gateway).read(
        { staffMemberId: 'staff-valeria' },
        staff('administrator'),
      ),
    ).resolves.toEqual({
      kind: 'monthly',
      owedSince: null,
      history: [
        {
          amountCentavos: 280_000,
          effectiveFrom: month('2026-11'),
          effectiveUntil: null,
        },
        {
          amountCentavos: 260_000,
          effectiveFrom: month('2026-08'),
          effectiveUntil: month('2026-11'),
        },
      ],
    });
    expect(gateway.list).toHaveBeenCalledWith('staff-valeria', 'monthly');
  });

  it('pays a Nutritionist per Evaluation and a Coordinator a monthly base', async () => {
    await expect(
      salaries(gatewayWith('NUTRITIONIST')).read(
        { staffMemberId: 'staff-sofia' },
        staff('administrator'),
      ),
    ).resolves.toEqual({
      kind: 'per_evaluation',
      owedSince: null,
      history: [],
    });
    await expect(
      salaries(gatewayWith('COORDINATOR')).read(
        { staffMemberId: 'staff-paula' },
        staff('administrator'),
      ),
    ).resolves.toMatchObject({ kind: 'monthly' });
  });

  it('keeps a new amount from the month she picks', async () => {
    const gateway = gatewayWith('ASSISTANT', [row('2026-11', 280_000)]);

    await salaries(gateway).set(
      {
        staffMemberId: 'staff-valeria',
        amountCentavos: 300_000,
        effectiveFrom: '2026-12',
      },
      staff('administrator', 'account-paola'),
    );

    expect(gateway.replace).toHaveBeenCalledWith({
      staffMemberId: 'staff-valeria',
      kind: 'monthly',
      amountCentavos: 300_000,
      effectiveFrom: month('2026-12'),
      actor: {
        accountId: 'account-paola',
        role: 'ADMINISTRATOR',
        impersonationId: null,
      },
      now,
    });
  });

  it('refuses a past month, a bad amount, and a role with no salary', async () => {
    const set = (
      input: { amountCentavos: number; effectiveFrom: string },
      role = 'ASSISTANT',
    ) =>
      salaries(gatewayWith(role)).set(
        { staffMemberId: 'staff-valeria', ...input },
        staff('administrator'),
      );

    await expect(
      set({ amountCentavos: 300_000, effectiveFrom: '2026-10' }),
    ).rejects.toEqual(new BackOfficeError('staff_salary_month_past'));
    await expect(
      set({ amountCentavos: 300_000, effectiveFrom: '2026-13' }),
    ).rejects.toEqual(new BackOfficeError('invalid_back_office_value'));
    for (const amountCentavos of [0, -5, 1.5, 100_000_001]) {
      await expect(
        set({ amountCentavos, effectiveFrom: '2026-11' }),
      ).rejects.toEqual(new BackOfficeError('invalid_back_office_value'));
    }
    await expect(
      set({ amountCentavos: 300_000, effectiveFrom: '2026-11' }, 'TRAINER'),
    ).rejects.toEqual(new BackOfficeError('staff_salary_not_applicable'));
  });

  it('starts a Nutritionist’s amount in a past month only from the first she is owed (V12-5)', async () => {
    const owing = () => {
      const gateway = gatewayWith('NUTRITIONIST');
      gateway.unpaidEvaluations.mockResolvedValue([
        { evaluationId: 'september', month: month('2026-09') },
        { evaluationId: 'october', month: month('2026-10') },
      ]);
      return gateway;
    };
    const set = (gateway: StaffSalaryGateway, effectiveFrom: string) =>
      salaries(gateway).set(
        { staffMemberId: 'staff-sofia', amountCentavos: 5_000, effectiveFrom },
        staff('administrator'),
      );

    await expect(set(owing(), '2026-08')).rejects.toEqual(
      new BackOfficeError('staff_salary_month_past'),
    );
    const gateway = owing();
    await set(gateway, '2026-10');
    expect(gateway.replace).toHaveBeenCalledTimes(1);
    expect(gateway.draftEvaluations).toHaveBeenCalledWith(['october'], now);
  });

  it('answers not found for no Staff Member, and refuses anyone but the Administrator', async () => {
    await expect(
      salaries(gatewayWith(null)).read(
        { staffMemberId: 'staff-x' },
        staff('administrator'),
      ),
    ).rejects.toEqual(new BackOfficeError('staff_member_not_found'));
    await expect(
      salaries(gatewayWith('ASSISTANT')).read(
        { staffMemberId: 'staff-x' },
        staff('coordinator'),
      ),
    ).rejects.toEqual(new BackOfficeError('back_office_access_denied'));
  });

  it('pays a month with the latest amount set from that month or before', () => {
    const rows = [row('2026-08', 260_000), row('2026-11', 280_000)];

    expect(salaryInForce(rows, month('2026-07'))).toBeNull();
    expect(salaryInForce(rows, month('2026-10'))).toBe(260_000);
    expect(salaryInForce(rows, month('2026-11'))).toBe(280_000);
    expect(salaryInForce(rows, month('2027-02'))).toBe(280_000);
  });
});
