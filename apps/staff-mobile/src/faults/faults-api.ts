import {
  reportStaffBranchEquipmentIssue,
  type EquipmentIssueDto,
  type SessionEquipmentIssueInputDto,
} from "@pilates/api-contracts";

import { requireStaffSuccess } from "../staff-api-error";

export type FaultsApi = {
  reportBranchIssue: (
    branchId: string,
    issue: SessionEquipmentIssueInputDto,
    options?: RequestInit,
  ) => Promise<EquipmentIssueDto>;
};

// E-I17/H06: the Trainer and the Assistant report a fault from Perfil, on a
// Branch rather than a class. A class's report keeps its own endpoint.
export function createFaultsApi(fetcher: typeof globalThis.fetch): FaultsApi {
  return {
    async reportBranchIssue(branchId, issue, options) {
      return requireStaffSuccess(
        await reportStaffBranchEquipmentIssue(branchId, issue, options, fetcher),
      );
    },
  };
}
