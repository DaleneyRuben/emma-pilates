import {
  reportTrainerEquipmentIssue,
  useGetCurrentStaffMemberProfile,
  useGetTrainerSessionRoster,
  useListStaffBranchEquipment,
  useListTrainerSessionEquipment,
  type SessionEquipmentIssueInputDto,
  type SessionEquipmentTypeDto,
} from "@pilates/api-contracts";
import { formatTimeRange } from "@pilates/mobile-core";

import type { ReportFaultParams } from "../navigation/staff-route-params";
import { requireStaffSuccess, StaffApiError } from "../staff-api-error";
import { useStaffFetcher } from "../staff-fetcher";
import { useRetriedRequest } from "../use-retried-request";
import { createFaultsApi } from "./faults-api";

const CONFLICT = "equipment_damage_exceeds_usable";

export type ReportOutcome = "sent" | "conflict";

export type FaultSource = {
  /** The header's back control: the class (E-I10) or «Perfil» (E-I10e). */
  back: string;
  branchName: string | undefined;
  /** The Branch's types, or undefined while loading. */
  types: SessionEquipmentTypeDto[] | undefined;
  /** The class's own type, chosen first; null from Perfil. */
  typeId: string | null;
  isPending: boolean;
  isError: boolean;
  refetch: () => Promise<unknown>;
  /** Throws when the report failed for any reason but the usable-count conflict. */
  report: (input: SessionEquipmentIssueInputDto) => Promise<ReportOutcome>;
};

/** The usable-count conflict is an outcome of its own; any other refusal is a failure. */
async function outcomeOf(report: Promise<unknown>): Promise<ReportOutcome> {
  try {
    await report;
    return "sent";
  } catch (error) {
    if (error instanceof StaffApiError && error.status === 409 && error.code === CONFLICT)
      return "conflict";
    throw error;
  }
}

/**
 * Where a fault report comes from: a class of her agenda (`{sessionId}`, S26)
 * or a Branch picked from Perfil (`{branchId}`, E-I17). Both read the same
 * equipment shape and post the same input; only the endpoints differ.
 */
export function useFaultSource(params: ReportFaultParams): FaultSource {
  const fetcher = useStaffFetcher();
  const retried = useRetriedRequest();
  const sessionId = "sessionId" in params ? params.sessionId : null;
  const branchId = "branchId" in params ? params.branchId : null;
  const roster = useGetTrainerSessionRoster(sessionId ?? "", {
    fetcher,
    query: { enabled: sessionId !== null },
  });
  const sessionEquipment = useListTrainerSessionEquipment(sessionId ?? "", {
    fetcher,
    query: { enabled: sessionId !== null, refetchOnMount: "always" },
  });
  const profile = useGetCurrentStaffMemberProfile({
    fetcher,
    query: { enabled: branchId !== null },
  });
  const branchEquipment = useListStaffBranchEquipment(branchId ?? "", {
    fetcher,
    query: { enabled: branchId !== null, refetchOnMount: "always" },
  });

  if (sessionId !== null) {
    const session = roster.data?.status === 200 ? roster.data.data : undefined;
    const loaded = sessionEquipment.data?.status === 200 ? sessionEquipment.data.data : undefined;
    return {
      back:
        session === undefined
          ? "Volver"
          : `${session.classTypeName} · ${formatTimeRange(session.startsAt, session.endsAt).split(" – ")[0]}`,
      branchName: session?.branchName,
      types: loaded?.types,
      typeId: loaded?.typeId ?? null,
      isPending: sessionEquipment.isPending,
      isError: sessionEquipment.isError || (!sessionEquipment.isPending && loaded === undefined),
      refetch: () => sessionEquipment.refetch(),
      report: (input) =>
        outcomeOf(
          retried({ sessionId, input }, async (options) =>
            requireStaffSuccess(
              await reportTrainerEquipmentIssue(sessionId, input, options, fetcher),
            ),
          ),
        ),
    };
  }

  const member = profile.data?.status === 200 ? profile.data.data : undefined;
  const loaded = branchEquipment.data?.status === 200 ? branchEquipment.data.data : undefined;
  return {
    back: "Perfil",
    branchName: member?.branches.find((branch) => branch.id === branchId)?.name,
    types: loaded?.types,
    typeId: null,
    isPending: branchEquipment.isPending,
    isError: branchEquipment.isError || (!branchEquipment.isPending && loaded === undefined),
    refetch: () => branchEquipment.refetch(),
    report: (input) =>
      outcomeOf(
        retried({ branchId, input }, (options) =>
          createFaultsApi(fetcher).reportBranchIssue(branchId ?? "", input, options),
        ),
      ),
  };
}
