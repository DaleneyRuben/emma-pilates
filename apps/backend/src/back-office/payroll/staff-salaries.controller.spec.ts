import type { BackOfficeOperations } from '../back-office-http';
import { BackOfficeError } from '../back-office-errors';
import { StaffSalariesController } from './staff-salaries.controller';

const bearer = 'Bearer AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
const staffId = '5c7a1c55-2d6e-4b1f-8f0e-3c2a9d8e7f61';
const principal = {
  accountId: 'account-id',
  authenticationSessionId: 'session-id',
  identity: {
    kind: 'staff' as const,
    staffMemberId: 'me',
    role: 'administrator' as const,
  },
};
const month = (text: string) => new Date(`${text}-01T00:00:00.000Z`);

describe('staff salaries controller (owner, 2026-11-28)', () => {
  const resolvePrincipal = jest.fn();
  const staffSalaries = { read: jest.fn(), set: jest.fn() };
  const controller = new StaffSalariesController(
    { staffSalaries } as unknown as BackOfficeOperations,
    resolvePrincipal,
  );

  beforeEach(() => {
    jest.resetAllMocks();
    resolvePrincipal.mockResolvedValue(principal);
    staffSalaries.read.mockResolvedValue({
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
  });

  const expected = {
    kind: 'monthly',
    owedSince: null,
    history: [
      {
        amountCentavos: 280_000,
        effectiveFrom: '2026-11',
        effectiveUntil: null,
      },
      {
        amountCentavos: 260_000,
        effectiveFrom: '2026-08',
        effectiveUntil: '2026-11',
      },
    ],
  };

  it('reads her history with its months', async () => {
    await expect(controller.read(staffId, bearer)).resolves.toEqual(expected);
    expect(staffSalaries.read).toHaveBeenCalledWith(
      { staffMemberId: staffId },
      principal,
    );
  });

  it('keeps a new amount from a month and answers the history', async () => {
    await expect(
      controller.set(staffId, bearer, {
        amountCentavos: 300_000,
        effectiveFrom: '2026-12',
      }),
    ).resolves.toEqual(expected);
    expect(staffSalaries.set).toHaveBeenCalledWith(
      {
        staffMemberId: staffId,
        amountCentavos: 300_000,
        effectiveFrom: '2026-12',
      },
      principal,
    );
  });

  it('answers 400 for a malformed body or identifier, and the domain status otherwise', async () => {
    await expect(
      controller.set(staffId, bearer, {
        amountCentavos: '300000',
        effectiveFrom: '2026-12',
      }),
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      controller.set(staffId, bearer, {
        amountCentavos: 300_000,
        effectiveFrom: '2026-12-01',
      }),
    ).rejects.toMatchObject({ status: 400 });
    await expect(controller.read('nope', bearer)).rejects.toMatchObject({
      status: 400,
    });
    staffSalaries.read.mockRejectedValue(
      new BackOfficeError('staff_salary_not_applicable'),
    );
    await expect(controller.read(staffId, bearer)).rejects.toMatchObject({
      status: 409,
    });
  });
});
