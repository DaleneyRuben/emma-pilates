import {
  formatDateTime,
  formatListDate,
  type FreezeReviewDto,
} from "@pilates/api-contracts";

/** «jue 5 feb», the shared list date (FIX-090). */
const shortDay = (date: string): string => formatListDate(date);

/**
 * «jue 12 feb (antes jue 5 feb)»: what approving a pending request does to
 * the plan end (walkthrough finding 52; FIX-091 W16 B words it as the review
 * panel's «Vencería»); undefined when an older API does not send it.
 */
export function freezePendingPlanEnd(
  freeze: FreezeReviewDto,
): string | undefined {
  const { planEndsOn, planEndsOnAfter } = freeze;
  if (planEndsOn === undefined) return undefined;
  if (planEndsOnAfter === undefined || planEndsOnAfter === null) {
    return shortDay(planEndsOn);
  }
  return `${shortDay(planEndsOnAfter)} (antes ${shortDay(planEndsOn)})`;
}

/** «jue 12 feb (antes jue 5 feb)» once approved; the unchanged end when refused. */
export function freezeDecidedPlanEnd(
  freeze: FreezeReviewDto,
): string | undefined {
  const { planEndsOn, planEndsOnAfter, state } = freeze;
  if (planEndsOn === undefined) return undefined;
  if (
    state !== "approved" ||
    planEndsOnAfter === undefined ||
    planEndsOnAfter === null
  ) {
    return shortDay(planEndsOn);
  }
  return `${shortDay(planEndsOnAfter)} (antes ${shortDay(planEndsOn)})`;
}

/**
 * «Decidida por Paola Mendoza · dom 8 nov · 10:15» in La Paz time, dropping what
 * an older API leaves out. A pause for her health was given, not decided.
 */
export function freezeDecidedBy(freeze: FreezeReviewDto): string | undefined {
  const { decidedAt, decidedByName } = freeze;
  // A withdrawal is the Client's own (owner 2026-11-08), never a refusal,
  // unless the server names someone else: a health pause or a voided sale of
  // the studio took it off.
  const withdrawn = freeze.state === "withdrawn";
  const byStudio = decidedByName != null && decidedByName !== freeze.clientName;
  if (!decidedAt && !decidedByName && !withdrawn) return undefined;
  const verb = withdrawn
    ? "Retirada"
    : freeze.kind === "health"
      ? "La dio"
      : "Decidida";
  const by = withdrawn
    ? byStudio
      ? " por el estudio"
      : " por la clienta"
    : decidedByName
      ? `${freeze.kind === "health" ? " " : " por "}${decidedByName}`
      : "";
  if (!decidedAt) return `${verb}${by}`;
  const when =
    freeze.kind === "health" ? shortDay(decidedAt) : formatDateTime(decidedAt);
  return `${verb}${by} · ${when}`;
}
