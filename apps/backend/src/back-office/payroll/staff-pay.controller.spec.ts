import type { BackOfficeOperations } from '../back-office-http';
import { StaffPayController } from './staff-pay.controller';

const bearer = 'Bearer AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
const principal = {
  accountId: 'account-id',
  authenticationSessionId: 'session-id',
  identity: {
    kind: 'staff' as const,
    staffMemberId: 'me',
    role: 'administrator' as const,
  },
};
const utc = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
const statement = {
  id: 'statement-1',
  staffMemberId: 'staff-sofia',
  staffMemberName: 'Sofía Mercado',
  month: utc('2026-11-01'),
  periodStart: utc('2026-11-01'),
  periodEnd: utc('2026-12-01'),
  approvableOn: utc('2026-12-01'),
  state: 'approved' as const,
  totalCentavos: 45_000,
  salaryPaymentId: 'payment-1',
  lines: [
    {
      kind: 'evaluation',
      detail: 'mar 3 nov · Carla Rivas',
      amountCentavos: 5_000,
    },
  ],
};

// Owner, 2026-11-28: «Sueldos del personal» (E-D31) and Dinero › Sueldos ›
// «Personal» (RW-sueldos-personal).
describe('staff pay controller', () => {
  const resolvePrincipal = jest.fn();
  const staffPay = { readStaffPay: jest.fn() };
  const controller = new StaffPayController(
    { staffPay } as unknown as BackOfficeOperations,
    resolvePrincipal,
  );

  beforeEach(() => {
    jest.resetAllMocks();
    resolvePrincipal.mockResolvedValue(principal);
  });

  it('reads the month and answers its civil dates', async () => {
    staffPay.readStaffPay.mockResolvedValue({
      month: utc('2026-11-01'),
      rows: [
        {
          statement,
          role: 'nutritionist',
          standing: 'paid',
          paidOn: utc('2026-11-28'),
          paidAmountCentavos: 45_000,
          hasReceipt: true,
          payoutQr: 'available',
        },
      ],
      toPay: { count: 0, totalCentavos: 0 },
      later: { count: 0, totalCentavos: 0 },
      paid: { count: 1, totalCentavos: 45_000 },
      withoutAmount: [],
    });

    const read = await controller.read(bearer, '2026-11');

    expect(staffPay.readStaffPay).toHaveBeenCalledWith(
      { month: utc('2026-11-01') },
      principal,
    );
    expect(read).toEqual({
      month: '2026-11',
      rows: [
        {
          statement: {
            ...statement,
            month: '2026-11-01',
            periodStart: '2026-11-01',
            periodEnd: '2026-12-01',
            approvableOn: '2026-12-01',
          },
          role: 'nutritionist',
          standing: 'paid',
          paidOn: '2026-11-28',
          paidAmountCentavos: 45_000,
          hasReceipt: true,
          payoutQr: 'available',
        },
      ],
      toPay: { count: 0, totalCentavos: 0 },
      later: { count: 0, totalCentavos: 0 },
      paid: { count: 1, totalCentavos: 45_000 },
      withoutAmount: [],
    });
  });

  it('answers 400 without a real month', async () => {
    await expect(controller.read(bearer, undefined)).rejects.toMatchObject({
      status: 400,
    });
    await expect(controller.read(bearer, '2026-13')).rejects.toMatchObject({
      status: 400,
    });
  });
});
