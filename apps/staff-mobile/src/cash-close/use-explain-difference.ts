import {
  explainCashClose,
  type CashCloseDto,
  type CashCloseExplanationDto,
} from "@pilates/api-contracts";
import { randomUUID } from "expo-crypto";
import { useRef, useState } from "react";

import type { DifferenceReason } from "./cash-close-explanation";

/**
 * Sends one answer to «¿Qué pasó?», or its correction. The same answer sent
 * again keeps its key, so a lost reply is not written twice.
 */
export function useExplainDifference({
  close,
  fetcher,
  onAnsweredByOther,
  onSaved,
}: {
  close: CashCloseDto;
  fetcher: typeof globalThis.fetch;
  /** Someone else answered or corrected first. */
  onAnsweredByOther: () => Promise<void>;
  onSaved: (explanation: CashCloseExplanationDto) => void;
}) {
  const sent = useRef<{ answer: string; key: string } | null>(null);
  const [saving, setSaving] = useState<DifferenceReason | null>(null);
  const [failed, setFailed] = useState(false);

  const save = async (reason: DifferenceReason, detail: string | null) => {
    const body = { detail, reason, replacesId: close.explanation?.id ?? null };
    const answer = JSON.stringify(body);
    if (sent.current?.answer !== answer) sent.current = { answer, key: randomUUID() };
    setSaving(reason);
    setFailed(false);
    try {
      const response = await explainCashClose(
        close.id,
        body,
        { headers: { "idempotency-key": sent.current.key } },
        fetcher,
      );
      const status: number = response.status;
      if (status === 201) {
        onSaved(response.data);
        return;
      }
      const problem = response.data as unknown as { code?: unknown } | null;
      if (problem?.code === "cash_close_explanation_changed") {
        await onAnsweredByOther();
        return;
      }
      setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      setSaving(null);
    }
  };

  return { failed, forgetFailure: () => setFailed(false), save, saving };
}
