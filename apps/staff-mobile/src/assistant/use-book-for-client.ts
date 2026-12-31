import { useCallback } from "react";

import { useRetriedRequest } from "../use-retried-request";
import type { AssistantApi } from "./assistant-api";

/**
 * Books a class for a Client, or puts her on its waitlist. After a lost answer
 * the next tap is the same request, never a second one the server refuses.
 */
export function useBookForClient(api: AssistantApi) {
  const retried = useRetriedRequest();
  return useCallback(
    (kind: "booking" | "waitlist", sessionId: string, clientId: string) =>
      retried({ clientId, kind, sessionId }, ({ headers }) =>
        (kind === "waitlist" ? api.waitlistForClient : api.bookForClient)(
          sessionId,
          clientId,
          headers["idempotency-key"],
        ),
      ),
    [api, retried],
  );
}
