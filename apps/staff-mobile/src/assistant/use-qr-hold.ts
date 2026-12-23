import type { ShowQrDto } from "@pilates/api-contracts";
import { useCallback, useEffect, useRef } from "react";

import type { AssistantApi } from "./assistant-api";

/**
 * ADR-0019: while reception shows the studio's QR, the Client's discounted
 * place is held for her. `show` asks before the QR appears and fails when the
 * price is another. The place goes back when reception turns to cash or leaves
 * the form; if that message is lost, the API frees it after 15 minutes.
 */
export function useQrHold(api: AssistantApi, clientId: string) {
  // One request after another: a release never overtakes the hold it undoes.
  const line = useRef<Promise<void>>(Promise.resolve());
  const holding = useRef(false);

  const show = useCallback(
    (sale: ShowQrDto): Promise<void> => {
      holding.current = true;
      const asked = line.current.then(() => api.holdQrPrice(clientId, sale));
      line.current = asked.catch(() => undefined);
      return asked;
    },
    [api, clientId],
  );

  const release = useCallback(() => {
    if (!holding.current) return;
    holding.current = false;
    line.current = line.current.then(() => api.releaseQrPrice(clientId)).catch(() => undefined);
  }, [api, clientId]);

  /** The sale took the place over: there is nothing to give back. */
  const sold = useCallback(() => {
    holding.current = false;
  }, []);

  useEffect(() => release, [release]);

  return { release, show, sold };
}
