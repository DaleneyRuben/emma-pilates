import {
  closeStudio,
  previewStudioClosure,
  type CloseStudioDto,
  type StudioClosureDatesDto,
  type StudioClosureDto,
  type StudioClosurePreviewDto,
} from "@pilates/api-contracts";
import {
  queryOptions,
  skipToken,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { adminFetch } from "../api/fetcher";
import { idempotencyHeaders, useIdempotencyKey } from "../api/idempotency-key";
import { isApiError } from "../api/problem";

/** What closing those days would do; counted again on every opening. */
export const closurePreviewQueryOptions = (
  branchId: string,
  dates: StudioClosureDatesDto | null,
  counting: boolean,
) =>
  queryOptions({
    queryKey: ["studio-closure-preview", branchId, dates],
    queryFn:
      dates === null
        ? skipToken
        : async ({ signal }) =>
            (
              await previewStudioClosure(
                branchId,
                dates,
                { signal },
                adminFetch,
              )
            ).data as StudioClosurePreviewDto,
    // While closing, and after, the count that was shown stays.
    enabled: counting,
    refetchOnReconnect: false,
    staleTime: 0,
    gcTime: 0,
  });

/** Closes once: the same closure sent again gets the same answer. */
export function useCloseStudio(branchId: string) {
  const queryClient = useQueryClient();
  const keyFor = useIdempotencyKey();
  return useMutation({
    // It cannot be undone: never kept to be sent when the network is back.
    networkMode: "always",
    mutationFn: async (closure: CloseStudioDto) =>
      (
        await closeStudio(
          branchId,
          closure,
          idempotencyHeaders(keyFor({ branchId, closure })),
          adminFetch,
        )
      ).data as StudioClosureDto,
    // Classes, Plans, Evaluations and their counts all change. Not awaited:
    // whom to write to is shown at once.
    onSuccess: () => {
      void queryClient.invalidateQueries();
    },
  });
}

const problems: Record<string, string> = {
  studio_closure_invalid: "Revisa las fechas.",
  studio_closure_reason_required: "Escribe el motivo, hasta 40 letras.",
  studio_closure_access_denied: "No tienes permiso para cerrar días.",
  studio_closure_branch_not_found: "Esta sucursal ya no está activa.",
  studio_closure_in_past: "Elige una fecha desde hoy.",
  studio_closure_too_far: "Elige una fecha de los próximos 30 días.",
  studio_closure_already_closed: "Esos días ya están cerrados.",
};

/** Why those days cannot be closed, when the answer says so. */
export const closureRefusal = (error: unknown): string | undefined =>
  isApiError(error) ? problems[error.code] : undefined;

export const closureProblem = (error: unknown): string =>
  closureRefusal(error) ?? "No pudimos cerrar los días. Inténtalo de nuevo.";

/**
 * No answer, or a broken one: the days may be closed already. Once in doubt,
 * only the closure's own refusals settle it.
 */
export const mayHaveClosed = (error: unknown, inDoubt: boolean): boolean => {
  if (!isApiError(error)) return true;
  if (error.code in problems) return false;
  return inDoubt || error.status === 0 || error.status >= 500;
};
