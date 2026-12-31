import { BadRequestException, HttpException, HttpStatus } from '@nestjs/common';
import type { Response } from 'express';
import {
  StaffManagementError,
  type StaffManagementErrorCode,
} from './staff-management';

const statuses: Record<StaffManagementErrorCode, number> = {
  staff_access_denied: HttpStatus.FORBIDDEN,
  staff_member_not_found: HttpStatus.NOT_FOUND,
  email_in_use: HttpStatus.CONFLICT,
  email_throttled: HttpStatus.TOO_MANY_REQUESTS,
  invalid_branch_assignment: HttpStatus.BAD_REQUEST,
  trainer_has_upcoming_sessions: HttpStatus.CONFLICT,
  trainer_attendance_pending: HttpStatus.CONFLICT,
  last_administrator: HttpStatus.CONFLICT,
  own_staff_member: HttpStatus.CONFLICT,
  staff_member_deactivated: HttpStatus.CONFLICT,
  staff_member_not_pending: HttpStatus.CONFLICT,
  email_belongs_to_client: HttpStatus.CONFLICT,
  email_unchanged: HttpStatus.BAD_REQUEST,
  staff_member_not_active: HttpStatus.CONFLICT,
  email_change_not_pending: HttpStatus.NOT_FOUND,
  pay_period_trainer_only: HttpStatus.BAD_REQUEST,
  evaluation_pay_nutritionist_only: HttpStatus.BAD_REQUEST,
};

const details: Record<StaffManagementErrorCode, string> = {
  staff_access_denied: 'Staff management is limited to Administrators',
  staff_member_not_found: 'Staff Member not found',
  email_in_use: 'Email already belongs to another Account',
  email_throttled: 'Too many emails were sent to this recipient',
  invalid_branch_assignment:
    'Branches must exist, be active, and suit the Role',
  trainer_has_upcoming_sessions:
    'The Trainer still leads upcoming Sessions or Session Schedules',
  trainer_attendance_pending:
    'A class of the Trainer that started has no saved Attendance',
  last_administrator: 'The last active Administrator cannot be removed',
  own_staff_member: 'Administrators cannot change their own Staff Member',
  staff_member_deactivated: 'The Staff Member is deactivated',
  staff_member_not_pending: 'The Staff Member already activated',
  email_belongs_to_client: 'Email belongs to a Client Account',
  email_unchanged: 'The Staff Member already uses this email',
  staff_member_not_active: 'The Staff Member is not active',
  email_change_not_pending: 'No email change is waiting for confirmation',
  pay_period_trainer_only: 'Only a Trainer has a pay period',
  evaluation_pay_nutritionist_only: 'Only a Nutritionist has this pay',
};

export const invalidRequest = (detail: string) =>
  new BadRequestException({ code: 'invalid_request', detail });

// WEB-012 W6: a limited staff email says when it can be retried (ADR-0029).
export const run = async <Result>(
  work: () => Promise<Result>,
  response?: Response,
): Promise<Result> => {
  try {
    return await work();
  } catch (error) {
    if (error instanceof StaffManagementError) {
      if (error.code === 'email_throttled' && error.retryAfterSeconds > 0) {
        response?.setHeader('Retry-After', String(error.retryAfterSeconds));
      }
      throw new HttpException(
        {
          code: error.code,
          detail: details[error.code],
          // V03-05: which class to save, for the web to say it.
          ...(error.pendingAttendance === null
            ? {}
            : { extensions: { pendingAttendance: error.pendingAttendance } }),
        },
        statuses[error.code],
      );
    }
    throw error;
  }
};
