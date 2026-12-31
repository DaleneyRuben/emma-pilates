import type { AdminSessionScheduleDto } from "@pilates/api-contracts";

/**
 * The first date a change may take effect: today or later, and never before
 * the schedule's first class (the backend's `effective_date_invalid` rule).
 */
export const firstChangeDate = (
  schedule: AdminSessionScheduleDto,
  today: string,
): string => (schedule.effectiveFrom > today ? schedule.effectiveFrom : today);
