import {
  cancelSession,
  createOneOffSession,
  createSessionSchedules,
  endSessionSchedule,
  getGetBookingAnnouncementQueryKey,
  getListEquipmentFlaggedSessionsQueryKey,
  getListSessionSchedulesQueryKey,
  pauseSessionSchedule,
  resumeSessionSchedule,
  replaceSessionSchedule,
  updateSession,
  type SessionCancellationDto,
  type SessionChangeDto,
  type SessionInputDto,
  type SessionScheduleBatchDto,
  type SessionScheduleBatchInputDto,
  type SessionScheduleEndDto,
  type SessionScheduleInputDto,
  type SessionSchedulePauseDto,
  type SessionScheduleReplacementDto,
  type SessionScheduleResumeDto,
} from "@pilates/api-contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { isBranchScopedKey } from "../api/branch-scoped-key";
import { adminFetch } from "../api/fetcher";
import { isBranchSessionsKey } from "./schedule-queries";

export type ScheduleChange =
  | { kind: "create-session"; input: SessionInputDto }
  | { kind: "create-schedules"; input: SessionScheduleBatchInputDto }
  | { kind: "update-session"; sessionId: string; input: SessionChangeDto }
  | {
      kind: "replace-schedule";
      scheduleId: string;
      input: SessionScheduleInputDto;
    }
  | { kind: "end-schedule"; scheduleId: string; effectiveFrom: string }
  | {
      kind: "pause-schedule";
      scheduleId: string;
      pausedFrom: string;
      pausedUntil: string | null;
    }
  | { kind: "resume-schedule"; scheduleId: string }
  | { kind: "cancel-session"; sessionId: string };

export type ScheduleChangeResult =
  | { kind: "create-session" }
  | { kind: "create-schedules"; result: SessionScheduleBatchDto }
  | { kind: "update-session" }
  | { kind: "replace-schedule"; result: SessionScheduleReplacementDto }
  | { kind: "end-schedule"; result: SessionScheduleEndDto }
  | { kind: "pause-schedule"; result: SessionSchedulePauseDto }
  | { kind: "resume-schedule"; result: SessionScheduleResumeDto }
  | { kind: "cancel-session"; result: SessionCancellationDto };

async function send(change: ScheduleChange): Promise<ScheduleChangeResult> {
  switch (change.kind) {
    case "create-session":
      await createOneOffSession(change.input, undefined, adminFetch);
      return { kind: change.kind };
    case "create-schedules":
      return {
        kind: change.kind,
        result: (
          await createSessionSchedules(change.input, undefined, adminFetch)
        ).data as SessionScheduleBatchDto,
      };
    case "update-session":
      await updateSession(
        change.sessionId,
        change.input,
        undefined,
        adminFetch,
      );
      return { kind: change.kind };
    case "replace-schedule":
      return {
        kind: change.kind,
        result: (
          await replaceSessionSchedule(
            change.scheduleId,
            change.input,
            undefined,
            adminFetch,
          )
        ).data as SessionScheduleReplacementDto,
      };
    case "end-schedule":
      return {
        kind: change.kind,
        result: (
          await endSessionSchedule(
            change.scheduleId,
            { effectiveFrom: change.effectiveFrom },
            undefined,
            adminFetch,
          )
        ).data as SessionScheduleEndDto,
      };
    case "pause-schedule":
      return {
        kind: change.kind,
        result: (
          await pauseSessionSchedule(
            change.scheduleId,
            { pausedFrom: change.pausedFrom, pausedUntil: change.pausedUntil },
            undefined,
            adminFetch,
          )
        ).data as SessionSchedulePauseDto,
      };
    case "resume-schedule":
      return {
        kind: change.kind,
        result: (
          await resumeSessionSchedule(change.scheduleId, undefined, adminFetch)
        ).data as SessionScheduleResumeDto,
      };
    case "cancel-session":
      return {
        kind: change.kind,
        result: (await cancelSession(change.sessionId, undefined, adminFetch))
          .data as SessionCancellationDto,
      };
  }
}

/**
 * ADR-0042: every schedule change refetches exactly the selected Branch's
 * cached weeks, their equipment flags and weekly schedules; other Branches' weeks stay as they are.
 */
export function useScheduleChange(branchId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: send,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({
          predicate: isBranchSessionsKey(branchId),
        }),
        queryClient.invalidateQueries({
          predicate: isBranchScopedKey(
            getListEquipmentFlaggedSessionsQueryKey()[0],
            branchId,
          ),
        }),
        queryClient.invalidateQueries({
          queryKey: getListSessionSchedulesQueryKey({ branchId }),
        }),
        // The first week's classes (booking ADR-0022).
        queryClient.invalidateQueries({
          queryKey: getGetBookingAnnouncementQueryKey(),
        }),
      ]),
  });
}
