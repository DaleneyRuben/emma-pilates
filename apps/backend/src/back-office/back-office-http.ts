import type { StaffPay } from './payroll/staff-pay';
import type { StaffSalaries } from './payroll/staff-salaries';
import type { StaffPayPeriods } from './payroll/staff-pay-periods';
import type { OwnEarnings } from './payroll/prisma-own-earnings';
import {
  BadRequestException,
  HttpException,
  StreamableFile,
} from '@nestjs/common';
import {
  isReceiptVariant,
  type ReceiptVariant,
} from '../uploads/private-image-object';
import {
  authenticateBearer,
  type PrincipalResolver,
} from '../system-identity/authentication/bearer-principal';
import { BackOfficeError } from './back-office-errors';
import type { CashCloseExplanations } from './cash-close/prisma-cash-close-explanations';
import type { CashCloses } from './cash-close/prisma-cash-closes';
import { parseUuidValue } from './back-office.dto';
import type { EquipmentOperations } from './equipment/prisma-equipment';
import type { EquipmentStockOperations } from './equipment/prisma-equipment-stocks';
import type { EquipmentTypeOperations } from './equipment/prisma-equipment-types';
import type { SessionEquipment } from './equipment/prisma-session-equipment';
import type { Expenses } from './expenses/prisma-expenses';
import type { ExpenseMonth } from './expenses/prisma-expense-month';
import type { VoidExpense } from './expenses/prisma-void-expense';
import type { PayoutQrs } from './payout-qr/payout-qrs';
import type { PayStatements } from './payroll/prisma-pay-statements';
import type { SalaryPayments } from './payroll/prisma-salary-payments';
import type { SalaryReceipts } from './payroll/prisma-salary-receipts';
import type { ExpenseReport } from './reports/prisma-expense-report';
import type { Finance } from './finance/prisma-finance';
import type { Supplies } from './supplies/prisma-supplies';

// What every Back Office controller shares: the operations it calls, bearer
// authentication, and the mapping of Back Office errors to RFC 9457 problems.
export const backOfficeOperations = Symbol('backOfficeOperations');

export type BackOfficeOperations = {
  supplies: Supplies;
  salaryPayments: SalaryPayments;
  salaryReceipts: SalaryReceipts;
  payStatements: PayStatements;
  expenses: Expenses & VoidExpense & ExpenseMonth;
  report: ExpenseReport;
  finance: Finance;
  equipment: EquipmentOperations;
  equipmentTypes: EquipmentTypeOperations;
  equipmentStocks: EquipmentStockOperations;
  sessionEquipment: SessionEquipment;
  cashCloses: CashCloses & CashCloseExplanations;
  payoutQrs: PayoutQrs;
  staffSalaries: StaffSalaries;
  staffPayPeriods: StaffPayPeriods;
  ownEarnings: OwnEarnings;
  staffPay: StaffPay;
};

export const idempotencyHeader = {
  name: 'idempotency-key',
  required: true,
  schema: { format: 'uuid' },
} as const;

const invalidRequest = (detail: string) =>
  new BadRequestException({ code: 'invalid_request', detail });

export const run = async <Result>(
  work: () => Promise<Result>,
): Promise<Result> => {
  try {
    return await work();
  } catch (error) {
    if (error instanceof BackOfficeError) {
      throw new HttpException(
        { code: error.code, detail: error.message },
        error.status,
      );
    }
    throw error;
  }
};

export const parsed = <Value>(
  result: { success: true; data: Value } | { success: false },
  detail: string,
): Value => {
  if (!result.success) throw invalidRequest(detail);
  return result.data;
};

export const requireId = (value: string, detail: string): string => {
  const id = parseUuidValue(value);
  if (id === null) throw invalidRequest(detail);
  return id;
};

export const requireIdempotencyKey = (value: string | undefined): string => {
  const key = parseUuidValue(value);
  if (key === null) throw invalidRequest('Idempotency-Key must be a UUID');
  return key;
};

export const optionalIdempotencyKey = (
  value: string | undefined,
): string | undefined =>
  value === undefined ? undefined : requireIdempotencyKey(value);

// The uploads storage port, narrowed to streaming a receipt (BKO-008).
export type ReceiptStorage = { get(key: string): Promise<Buffer> };

type HeaderSink = { setHeader(name: string, value: string): unknown };

// BKO-008: a Salary Payment's receipt, read for one caller and never cached,
// as Booking serves a transfer's (ADR-0026, ADR-0063).
export const streamSalaryReceipt = async (
  readReceipt: (command: {
    salaryPaymentId: string;
    variant: ReceiptVariant;
  }) => Promise<{ objectKey: string; mediaType: string }>,
  storage: ReceiptStorage,
  input: { salaryPaymentId: string; variant: string | undefined },
  response: HeaderSink,
): Promise<StreamableFile> => {
  const salaryPaymentId = requireId(
    input.salaryPaymentId,
    'Invalid Salary Payment identifier',
  );
  const variant = input.variant ?? 'readable';
  if (!isReceiptVariant(variant))
    throw invalidRequest('Invalid receipt variant');
  const receipt = await run(() => readReceipt({ salaryPaymentId, variant }));
  const bytes = await storage.get(receipt.objectKey);
  response.setHeader('Content-Type', receipt.mediaType);
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  return new StreamableFile(bytes);
};

export abstract class BackOfficeController {
  constructor(
    protected readonly operations: BackOfficeOperations,
    private readonly principalResolver: PrincipalResolver,
  ) {}

  protected authenticate(authorization: string | undefined) {
    return authenticateBearer(this.principalResolver, authorization);
  }
}
