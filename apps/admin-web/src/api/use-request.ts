import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";

/**
 * Sends a call that is not a query or a mutation of its own through the
 * QueryClient all the same, so its failure is seen like any other: an ended
 * session goes to Login (6-10) and the rest to error monitoring. The caller
 * still gets the answer or the error.
 */
export function useRequest(): <T>(send: () => Promise<T>) => Promise<T> {
  const queryClient = useQueryClient();
  return useCallback(
    <T>(send: () => Promise<T>) =>
      queryClient
        .getMutationCache()
        .build<T, Error, void, unknown>(queryClient, {
          mutationFn: send,
          // Fails at once without a connection: never kept to be sent later.
          networkMode: "always",
        })
        .execute(undefined),
    [queryClient],
  );
}
