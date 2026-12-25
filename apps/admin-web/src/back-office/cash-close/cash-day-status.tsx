import type { CashDayDto } from "@pilates/api-contracts";
import { StatusPill } from "../../components/ui/status-pill";

const statuses = {
  closed: { tone: "exito", label: "Cerrada" },
  missing: { tone: "accion", label: "Sin cierre" },
  open: { tone: "neutral", label: "Abierta" },
} as const;

export function DayStatus({ day }: { day: CashDayDto }) {
  const status = statuses[day.status];
  return <StatusPill tone={status.tone}>{status.label}</StatusPill>;
}

/** 17B: a difference nobody has explained yet. */
export function UnexplainedPill() {
  return <StatusPill tone="neutral">Sin explicar</StatusPill>;
}
