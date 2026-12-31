import { randomUUID } from "expo-crypto";
import { useCallback, useRef } from "react";

type Keyed = { headers: { "idempotency-key": string } };

/** A definite answer: the server took the request, or refused it. */
const isRefusal = (error: unknown): boolean => {
  const status = (error as { status?: unknown } | null)?.status;
  return typeof status === "number" && status < 500;
};

/**
 * Sends a request under an Idempotency-Key (ADR-0060). The same content keeps
 * its key while its answer is unknown (it was lost, or the server failed), so
 * the API takes the next tap as the same request. Other content, or a definite
 * answer, starts a new one. `send` throws an error with the HTTP `status` when
 * the server refuses.
 */
export function useRetriedRequest() {
  const unanswered = useRef<{ content: string; key: string } | null>(null);
  return useCallback(async <T>(content: unknown, send: (options: Keyed) => Promise<T>) => {
    const serialized = JSON.stringify(content);
    if (unanswered.current?.content !== serialized) {
      unanswered.current = { content: serialized, key: randomUUID() };
    }
    try {
      const answer = await send({ headers: { "idempotency-key": unanswered.current.key } });
      unanswered.current = null;
      return answer;
    } catch (error) {
      if (isRefusal(error)) unanswered.current = null;
      throw error;
    }
  }, []);
}
