import {
  auditActorOf,
  type AuditActor,
} from '../../system-identity/authentication/audit-actor';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';

export type AdministrationErrorCode =
  | 'administration_access_denied'
  | 'branch_not_found'
  | 'class_type_not_found'
  | 'plan_not_found'
  | 'session_schedule_not_found'
  | 'session_not_found'
  | 'evaluation_not_found'
  | 'client_not_found'
  | 'contact_alert_not_found'
  | 'client_name_required'
  | 'promotion_contact_not_found'
  | 'branch_in_use'
  | 'class_type_in_use'
  | 'branch_name_taken'
  | 'class_type_name_taken'
  | 'plan_name_taken'
  | 'invalid_catalog_value'
  | 'invalid_schedule'
  | 'trainer_not_assignable'
  | 'session_overlap'
  | 'schedule_rows_overlap'
  | 'session_not_editable'
  | 'capacity_below_bookings'
  | 'effective_date_invalid'
  | 'session_schedule_paused'
  | 'session_schedule_not_paused'
  | 'booking_not_found'
  | 'arrival_not_open'
  | 'attendance_review_not_found'
  | 'attendance_review_answered'
  | 'attendance_review_paid'
  | 'day_off_invalid'
  | 'day_off_not_found'
  | 'day_off_overlaps'
  | 'day_off_decided'
  | 'day_off_over'
  | 'contact_invalid'
  | 'client_contact_not_found'
  | 'sale_not_found'
  | 'sale_mistake_invalid'
  | 'sale_mistake_closed';

const statuses: Record<AdministrationErrorCode, number> = {
  administration_access_denied: 403,
  branch_not_found: 404,
  class_type_not_found: 404,
  plan_not_found: 404,
  session_schedule_not_found: 404,
  session_not_found: 404,
  evaluation_not_found: 404,
  client_not_found: 404,
  contact_alert_not_found: 404,
  client_name_required: 400,
  promotion_contact_not_found: 404,
  branch_in_use: 409,
  class_type_in_use: 409,
  branch_name_taken: 409,
  class_type_name_taken: 409,
  plan_name_taken: 409,
  invalid_catalog_value: 400,
  invalid_schedule: 400,
  trainer_not_assignable: 409,
  session_overlap: 409,
  schedule_rows_overlap: 409,
  session_not_editable: 409,
  capacity_below_bookings: 409,
  effective_date_invalid: 400,
  session_schedule_paused: 409,
  session_schedule_not_paused: 409,
  booking_not_found: 404,
  arrival_not_open: 409,
  attendance_review_not_found: 404,
  attendance_review_answered: 409,
  attendance_review_paid: 409,
  day_off_invalid: 400,
  day_off_not_found: 404,
  day_off_overlaps: 409,
  day_off_decided: 409,
  day_off_over: 409,
  contact_invalid: 400,
  client_contact_not_found: 404,
  sale_not_found: 404,
  sale_mistake_invalid: 400,
  sale_mistake_closed: 409,
};

export class AdministrationError extends Error {
  readonly status: number;

  constructor(
    readonly code: AdministrationErrorCode,
    detail?: string,
  ) {
    super(detail ?? code);
    this.name = 'AdministrationError';
    this.status = statuses[code];
  }
}

// `accountId` is the acting Staff Member's own Account, for unaudited actor
// columns; `audit` is who the audit record names (ADR-0100).
export type AdministratorActor = {
  accountId: string;
  staffMemberId: string;
  audit: AuditActor;
};

export const requireAdministrator = (
  principal: AuthenticatedPrincipal,
): AdministratorActor => {
  if (
    principal.identity.kind !== 'staff' ||
    principal.identity.role !== 'administrator'
  ) {
    throw new AdministrationError('administration_access_denied');
  }
  return {
    accountId: principal.accountId,
    staffMemberId: principal.identity.staffMemberId,
    audit: auditActorOf(principal),
  };
};

export type OperationsActor = AdministratorActor & {
  role: 'administrator' | 'coordinator';
};

// ADR-0102: the studio's operation without money, for the Administrator and
// the Coordinator. Every money decision keeps requireAdministrator.
export const requireOperations = (
  principal: AuthenticatedPrincipal,
): OperationsActor => {
  if (
    principal.identity.kind !== 'staff' ||
    (principal.identity.role !== 'administrator' &&
      principal.identity.role !== 'coordinator')
  ) {
    throw new AdministrationError('administration_access_denied');
  }
  return {
    accountId: principal.accountId,
    staffMemberId: principal.identity.staffMemberId,
    role: principal.identity.role,
    audit: auditActorOf(principal),
  };
};

// Constraint names arrive only in the driver cause (see NUT-002 notes).
export const databaseCause = (error: unknown): string => {
  const meta = (
    error as { meta?: { driverAdapterError?: { cause?: unknown } } }
  )?.meta;
  const cause = meta?.driverAdapterError?.cause as
    { originalMessage?: string; constraint?: { index?: string } } | undefined;
  return `${cause?.originalMessage ?? ''} ${JSON.stringify(cause ?? {})} ${
    error instanceof Error ? error.message : ''
  }`;
};
