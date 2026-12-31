import {
  type StaffGenderCode,
  cancelStaffMemberEmailChange,
  cancelStaffMemberInvitation,
  changeStaffMemberBranches,
  changeStaffMemberContact,
  changeStaffMemberRole,
  correctStaffMemberEmail,
  createStaffMember,
  deactivateStaffMember,
  getListStaffMembersQueryKey,
  listStaffMembers,
  requestStaffMemberEmailChange,
  resendStaffMemberActivation,
  resendStaffMemberEmailChange,
  type ChangeStaffRoleDto,
  type CreateStaffMemberDto,
  type ListStaffMembersParams,
  type StaffMemberDto,
  type StaffMemberPageDto,
} from "@pilates/api-contracts";
import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { adminFetch } from "../../api/fetcher";
import type { StaffSearch } from "../people-search";

export const staffTableQueryOptions = (search: StaffSearch) => {
  const params: ListStaffMembersParams = {
    page: search.page,
    pageSize: search.pageSize,
    ...(search.role === "all" ? {} : { role: search.role }),
  };
  return queryOptions({
    queryKey: getListStaffMembersQueryKey(params),
    queryFn: async ({ signal }) =>
      (await listStaffMembers(params, { signal }, adminFetch))
        .data as StaffMemberPageDto,
    placeholderData: keepPreviousData,
  });
};

/** «7 miembros activos» on the title's line, whatever the filter shows. */
export const activeStaffCountQueryOptions = () => {
  const params: ListStaffMembersParams = {
    status: "active",
    page: 1,
    pageSize: 1,
  };
  return queryOptions({
    queryKey: getListStaffMembersQueryKey(params),
    queryFn: async ({ signal }) =>
      (
        (await listStaffMembers(params, { signal }, adminFetch))
          .data as StaffMemberPageDto
      ).totalItems,
  });
};

/** Whether an invitation to this address still has a link that opens. */
export const hasWorkingInvitation = async (
  queryClient: QueryClient,
  email: string,
): Promise<boolean> => {
  const params: ListStaffMembersParams = {
    status: "pending",
    page: 1,
    pageSize: 100,
  };
  const { items } = await queryClient.fetchQuery({
    queryKey: getListStaffMembersQueryKey(params),
    queryFn: async ({ signal }) =>
      (await listStaffMembers(params, { signal }, adminFetch))
        .data as StaffMemberPageDto,
    staleTime: 0,
  });
  return items.some(
    (member) =>
      member.email.toLowerCase() === email.toLowerCase() &&
      member.activationExpiresAt !== null &&
      Date.parse(member.activationExpiresAt) > Date.now(),
  );
};

type StaffChange =
  | { kind: "create"; input: CreateStaffMemberDto }
  | { kind: "resend"; staffMemberId: string }
  | { kind: "role"; staffMemberId: string; input: ChangeStaffRoleDto }
  | { kind: "branches"; staffMemberId: string; branchIds: string[] }
  | {
      kind: "contact";
      staffMemberId: string;
      name: string;
      phone: string | null;
      /** FIX-081: only when it changed. */
      gender?: StaffGenderCode;
    }
  | { kind: "deactivate"; staffMemberId: string }
  | { kind: "correctEmail"; staffMemberId: string; email: string }
  | { kind: "cancelInvitation"; staffMemberId: string }
  // FIX-039: an active member's login email, confirmed by the new address.
  | { kind: "requestEmailChange"; staffMemberId: string; email: string }
  | { kind: "resendEmailChange"; staffMemberId: string }
  | { kind: "cancelEmailChange"; staffMemberId: string };

const send = async (change: StaffChange) => {
  switch (change.kind) {
    case "create":
      return createStaffMember(change.input, undefined, adminFetch);
    case "resend":
      return resendStaffMemberActivation(
        change.staffMemberId,
        undefined,
        adminFetch,
      );
    case "role":
      return changeStaffMemberRole(
        change.staffMemberId,
        change.input,
        undefined,
        adminFetch,
      );
    case "branches":
      return changeStaffMemberBranches(
        change.staffMemberId,
        { branchIds: change.branchIds },
        undefined,
        adminFetch,
      );
    case "contact":
      return changeStaffMemberContact(
        change.staffMemberId,
        {
          name: change.name,
          phone: change.phone,
          ...(change.gender === undefined ? {} : { gender: change.gender }),
        },
        undefined,
        adminFetch,
      );
    case "deactivate":
      return deactivateStaffMember(change.staffMemberId, undefined, adminFetch);
    case "correctEmail":
      return correctStaffMemberEmail(
        change.staffMemberId,
        { email: change.email },
        undefined,
        adminFetch,
      );
    case "cancelInvitation":
      return cancelStaffMemberInvitation(
        change.staffMemberId,
        undefined,
        adminFetch,
      );
    case "requestEmailChange":
      return requestStaffMemberEmailChange(
        change.staffMemberId,
        { email: change.email },
        undefined,
        adminFetch,
      );
    case "resendEmailChange":
      return resendStaffMemberEmailChange(
        change.staffMemberId,
        undefined,
        adminFetch,
      );
    case "cancelEmailChange":
      return cancelStaffMemberEmailChange(
        change.staffMemberId,
        undefined,
        adminFetch,
      );
  }
};

/**
 * Every staff list shares one key prefix: the Personal table and the
 * Trainers Horario's Session form offers per Branch
 * (`branchTrainersQueryOptions`), so a change refreshes both and nothing
 * else (ADR-0042).
 */
export function useStaffChange() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (change: StaffChange): Promise<StaffMemberDto> =>
      (await send(change)).data as StaffMemberDto,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: getListStaffMembersQueryKey(),
      }),
  });
}
