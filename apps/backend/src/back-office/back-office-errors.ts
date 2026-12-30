import type { AuthenticatedPrincipal } from '../system-identity/authentication/resolve-authenticated-principal';

export type BackOfficeErrorCode =
  | 'back_office_access_denied'
  | 'branch_not_found'
  | 'branch_archived'
  | 'supply_not_found'
  | 'supply_name_taken'
  | 'supply_archived'
  | 'insufficient_stock'
  | 'invalid_back_office_value'
  | 'date_in_future'
  | 'staff_member_not_found'
  | 'salary_payment_not_found'
  | 'salary_receipt_not_ready'
  | 'salary_receipt_required'
  | 'salary_receipt_not_found'
  | 'pay_statement_not_found'
  | 'pay_statement_month_open'
  | 'pay_statement_period_overlaps'
  | 'pay_statement_already_paid'
  | 'pay_statement_total_changed'
  | 'pay_statement_attendance_in_review'
  | 'pay_statement_attendance_pending'
  | 'expense_not_found'
  | 'expense_voided'
  | 'recurring_expense_not_found'
  | 'recurring_expense_not_pending'
  | 'expense_category_not_found'
  | 'expense_category_name_taken'
  | 'expense_category_in_use'
  | 'branch_not_assigned'
  | 'cash_close_already_recorded'
  | 'cash_close_expected_changed'
  | 'cash_close_not_found'
  | 'cash_close_without_difference'
  | 'cash_close_explanation_changed'
  | 'idempotency_key_reused'
  | 'equipment_not_found'
  | 'equipment_number_taken'
  | 'equipment_archived'
  | 'equipment_issue_not_found'
  | 'equipment_issue_resolved'
  | 'equipment_issue_not_stock'
  | 'equipment_type_not_found'
  | 'equipment_type_name_taken'
  | 'equipment_type_in_use'
  | 'equipment_type_not_unit'
  | 'equipment_type_not_quantity'
  | 'equipment_quantity_below_damaged'
  | 'equipment_damage_exceeds_usable'
  | 'payout_qr_not_ready'
  | 'payout_qr_not_found'
  | 'payout_qr_problem_reported'
  | 'payout_qr_problem_reason_invalid'
  | 'payout_qr_valid_until_invalid'
  | 'staff_salary_not_applicable'
  | 'staff_salary_month_past'
  | 'staff_pay_period_not_applicable';

const statuses: Record<BackOfficeErrorCode, number> = {
  back_office_access_denied: 403,
  branch_not_found: 404,
  branch_archived: 409,
  supply_not_found: 404,
  supply_name_taken: 409,
  supply_archived: 409,
  insufficient_stock: 409,
  invalid_back_office_value: 400,
  date_in_future: 400,
  staff_member_not_found: 404,
  salary_payment_not_found: 404,
  salary_receipt_not_ready: 409,
  salary_receipt_required: 400,
  salary_receipt_not_found: 404,
  pay_statement_not_found: 404,
  pay_statement_month_open: 409,
  pay_statement_period_overlaps: 409,
  pay_statement_already_paid: 409,
  pay_statement_total_changed: 409,
  pay_statement_attendance_in_review: 409,
  pay_statement_attendance_pending: 409,
  expense_not_found: 404,
  expense_voided: 409,
  recurring_expense_not_found: 404,
  recurring_expense_not_pending: 409,
  expense_category_not_found: 404,
  expense_category_name_taken: 409,
  expense_category_in_use: 409,
  branch_not_assigned: 403,
  cash_close_already_recorded: 409,
  cash_close_expected_changed: 409,
  cash_close_not_found: 404,
  cash_close_without_difference: 409,
  cash_close_explanation_changed: 409,
  idempotency_key_reused: 409,
  equipment_not_found: 404,
  equipment_number_taken: 409,
  equipment_archived: 409,
  equipment_issue_not_found: 404,
  equipment_issue_resolved: 409,
  equipment_issue_not_stock: 409,
  equipment_type_not_found: 404,
  equipment_type_name_taken: 409,
  equipment_type_in_use: 409,
  equipment_type_not_unit: 409,
  equipment_type_not_quantity: 409,
  equipment_quantity_below_damaged: 409,
  equipment_damage_exceeds_usable: 409,
  payout_qr_not_ready: 409,
  payout_qr_not_found: 404,
  payout_qr_problem_reported: 409,
  payout_qr_problem_reason_invalid: 400,
  payout_qr_valid_until_invalid: 400,
  staff_salary_not_applicable: 409,
  staff_salary_month_past: 400,
  staff_pay_period_not_applicable: 409,
};

export class BackOfficeError extends Error {
  readonly status: number;

  constructor(readonly code: BackOfficeErrorCode) {
    super(code);
    this.name = 'BackOfficeError';
    this.status = statuses[code];
  }
}

export type BackOfficeActor = { accountId: string };

// Back Office is admin-only (CONTEXT-MAP, BKO-001 D2).
export const requireAdministrator = (
  principal: AuthenticatedPrincipal,
): BackOfficeActor => {
  if (
    principal.identity.kind !== 'staff' ||
    principal.identity.role !== 'administrator'
  ) {
    throw new BackOfficeError('back_office_access_denied');
  }
  return { accountId: principal.accountId };
};

// Insumos' list and movements carry no amount: the Coordinator runs them with
// the Administrator; the Supply catalog stays the Administrator's (ADR-0108).
export const requireSupplyKeeper = (
  principal: AuthenticatedPrincipal,
): BackOfficeActor => {
  if (
    principal.identity.kind !== 'staff' ||
    (principal.identity.role !== 'administrator' &&
      principal.identity.role !== 'coordinator')
  ) {
    throw new BackOfficeError('back_office_access_denied');
  }
  return { accountId: principal.accountId };
};

// A Staff Member who is paid reads her own pay (BKO-006, ADR-0111): a
// Trainer, the Coordinator, a Nutritionist, or an Assistant. The
// Administrator reads everyone's through Sueldos instead; a Client is denied.
export const requirePayee = (principal: AuthenticatedPrincipal): string => {
  if (
    principal.identity.kind !== 'staff' ||
    principal.identity.role === 'administrator'
  ) {
    throw new BackOfficeError('back_office_access_denied');
  }
  return principal.identity.staffMemberId;
};

// Constraint names arrive only in the driver cause (see NUT-002 notes).
export const databaseCause = (error: unknown): string => {
  const meta = (
    error as { meta?: { driverAdapterError?: { cause?: unknown } } }
  )?.meta;
  const cause = meta?.driverAdapterError?.cause as
    { originalMessage?: string } | undefined;
  return `${cause?.originalMessage ?? ''} ${JSON.stringify(cause ?? {})} ${
    error instanceof Error ? error.message : ''
  }`;
};
