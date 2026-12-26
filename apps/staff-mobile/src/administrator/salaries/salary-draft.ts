import { useEffect, useState, useSyncExternalStore } from "react";

/**
 * What the Administrator chose on Pagar sueldo before paying; `amount` is null
 * while it is the statement's own total, which can still change (audit 2-148).
 */
export type SalaryDraft = { amount: number | null; paidOn: string; receiptAssetId: string | null };

// Review of #439: on a tablet Pagar sueldo first stands in Sueldos' panel and
// opening her lines or QR pushes a second Pagar sueldo. Both read one draft per
// statement, kept while either is mounted, so neither loses or contradicts it.
const drafts = new Map<string, { draft: SalaryDraft; holders: number }>();
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function useSalaryDraft(
  statementId: string,
  initial: SalaryDraft,
): [SalaryDraft, (patch: Partial<SalaryDraft>) => void] {
  const [fallback] = useState(initial);
  const draft = useSyncExternalStore(subscribe, () => drafts.get(statementId)?.draft ?? fallback);

  useEffect(() => {
    const entry = drafts.get(statementId) ?? { draft: fallback, holders: 0 };
    entry.holders += 1;
    drafts.set(statementId, entry);
    return () => {
      entry.holders -= 1;
      if (entry.holders === 0 && drafts.get(statementId) === entry) drafts.delete(statementId);
    };
  }, [fallback, statementId]);

  const change = (patch: Partial<SalaryDraft>) => {
    // A receipt upload can end after every Pagar sueldo of the statement
    // closed: nobody holds the draft then, so the change is dropped.
    const entry = drafts.get(statementId);
    if (entry === undefined || entry.holders === 0) return;
    entry.draft = { ...entry.draft, ...patch };
    listeners.forEach((listener) => listener());
  };
  return [draft, change];
}
