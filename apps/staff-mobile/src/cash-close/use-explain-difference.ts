import {
  explainCashClose,
  type CashCloseDto,
  type CashCloseExplanationDto,
} from "@pilates/api-contracts";
import { randomUUID } from "expo-crypto";
import { useState, type RefObject } from "react";

import type { DifferenceReason } from "./cash-close-explanation";

type Answer = { detail: string | null; reason: DifferenceReason };
type SentAnswer = Answer & { key: string; replacesId: string | null };
/** By close, the answer whose reply never came: it may be saved or not. */
export type SentAnswers = Map<string, SentAnswer>;

type Outcome = CashCloseExplanationDto | "answered-by-other" | "failed";

const same = (one: Answer, other: Answer) =>
  one.reason === other.reason && one.detail === other.detail;

/**
 * Sends one answer to «¿Qué pasó?», or its correction. The same answer sent
 * again keeps its key, so a lost reply is not written twice. A different one
 * first finds what the lost one left, and corrects it.
 */
export function useExplainDifference({
  close,
  fetcher,
  onAnsweredByOther,
  onReread,
  onSaved,
  sentAnswers,
}: {
  close: CashCloseDto;
  fetcher: typeof globalThis.fetch;
  /** Someone else answered or corrected first. */
  onAnsweredByOther: () => Promise<void>;
  onReread: (closeId: string) => Promise<CashCloseDto | null | undefined>;
  onSaved: (explanation: CashCloseExplanationDto) => void;
  sentAnswers: RefObject<SentAnswers>;
}) {
  const [saving, setSaving] = useState<DifferenceReason | null>(null);
  const [failed, setFailed] = useState(false);

  const send = async ({ key, ...body }: SentAnswer): Promise<Outcome> => {
    const response = await explainCashClose(
      close.id,
      body,
      { headers: { "idempotency-key": key } },
      fetcher,
    );
    const status: number = response.status;
    if (status === 201) return response.data;
    const problem = response.data as unknown as { code?: unknown } | null;
    return problem?.code === "cash_close_explanation_changed" ? "answered-by-other" : "failed";
  };

  /** What stands now, after an answer whose reply was lost. */
  const standing = async (lost: SentAnswer): Promise<Outcome | null> => {
    const current = await onReread(close.id);
    if (current === undefined) return "failed";
    // An earlier day leaves Caja once answered: the lost answer, sent again
    // with its key, says whether it is the one that was saved.
    if (current === null) return send(lost);
    const saved = current.explanation ?? null;
    return saved === null || saved.id === lost.replacesId || same(saved, lost)
      ? saved
      : "answered-by-other";
  };

  const attempt = async (answer: Answer): Promise<Outcome> => {
    let next = sentAnswers.current.get(close.id);
    // Caja already shows what followed the lost one, hers or someone else's.
    if (close.explanation && close.explanation.id !== next?.replacesId) next = undefined;
    if (next === undefined || !same(next, answer)) {
      const before = next === undefined ? (close.explanation ?? null) : await standing(next);
      if (typeof before === "string") return before;
      next = { ...answer, key: randomUUID(), replacesId: before?.id ?? null };
      sentAnswers.current.set(close.id, next);
    }
    return send(next);
  };

  const save = async (reason: DifferenceReason, detail: string | null) => {
    setSaving(reason);
    setFailed(false);
    const lost = sentAnswers.current.get(close.id);
    const again = lost !== undefined && same(lost, { detail, reason });
    const outcome = await attempt({ detail, reason }).catch((): Outcome => "failed");
    if (outcome === "failed") {
      setFailed(true);
    } else {
      sentAnswers.current.delete(close.id);
      if (outcome === "answered-by-other") await onAnsweredByOther();
      else {
        onSaved(outcome);
        // Sent again, the server repeats its first reply: someone may have
        // corrected it since.
        if (again) void onReread(close.id);
      }
    }
    setSaving(null);
  };

  /** Closed after a failure: Caja shows the answer if it was saved after all. */
  const leave = () => {
    if (sentAnswers.current.has(close.id)) void onReread(close.id);
  };

  return { failed, forgetFailure: () => setFailed(false), leave, save, saving };
}
