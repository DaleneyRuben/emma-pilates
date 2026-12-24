import {
  explainCashClose,
  type CashCloseDto,
  type CashCloseExplanationDto,
} from "@pilates/api-contracts";
import { randomUUID } from "expo-crypto";
import { useRef, useState } from "react";

import type { DifferenceReason } from "./cash-close-explanation";

const answerKey = (reason: string, detail: string | null) => JSON.stringify([reason, detail]);

/**
 * Sends one answer to «¿Qué pasó?», or its correction. The same answer sent
 * again keeps its key, so a lost reply is not written twice. A different one
 * first reads what the lost one left, and corrects it.
 */
export function useExplainDifference({
  close,
  fetcher,
  onAnsweredByOther,
  onReread,
  onSaved,
}: {
  close: CashCloseDto;
  fetcher: typeof globalThis.fetch;
  /** Someone else answered or corrected first. */
  onAnsweredByOther: () => Promise<void>;
  onReread: (closeId: string) => Promise<CashCloseDto | null | undefined>;
  onSaved: (explanation: CashCloseExplanationDto) => void;
}) {
  const sent = useRef<{ answer: string; key: string; replacesId: string | null } | null>(null);
  const [saving, setSaving] = useState<DifferenceReason | null>(null);
  const [failed, setFailed] = useState(false);

  const save = async (reason: DifferenceReason, detail: string | null) => {
    const answer = answerKey(reason, detail);
    setSaving(reason);
    setFailed(false);
    try {
      if (sent.current?.answer !== answer) {
        const current = sent.current === null ? close : await onReread(close.id);
        if (current === null) return;
        if (current === undefined) {
          setFailed(true);
          return;
        }
        const saved = current.explanation ?? null;
        const lost = sent.current;
        if (
          lost !== null &&
          saved !== null &&
          saved.id !== lost.replacesId &&
          answerKey(saved.reason, saved.detail) !== lost.answer
        ) {
          await onAnsweredByOther();
          return;
        }
        const replacesId = saved?.id ?? null;
        sent.current = { answer, key: randomUUID(), replacesId };
      }
      const { key, replacesId } = sent.current;
      const body = { detail, reason, replacesId };
      const response = await explainCashClose(
        close.id,
        body,
        { headers: { "idempotency-key": key } },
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

  /** Closed after a failure: Caja shows the answer if it was saved after all. */
  const leave = () => {
    if (sent.current !== null) void onReread(close.id);
  };

  return { failed, forgetFailure: () => setFailed(false), leave, save, saving };
}
