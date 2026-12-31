import { formatListDate, type FreezeReviewDto } from "@pilates/api-contracts";
import { formatStartTime } from "@pilates/mobile-core";

const atNoon = (civilDate: string) => new Date(`${civilDate}T12:00:00.000Z`);

/** «8 días» from the first to the last frozen day, both counted. */
export function freezeDays(startsOn: string, endsOn: string): string {
  const days = Math.round((atNoon(endsOn).getTime() - atNoon(startsOn).getTime()) / 86_400_000) + 1;
  return days === 1 ? "1 día" : `${days} días`;
}

/**
 * FIX-090: «vie 20 al dom 22 nov» when the freeze stays in one month, «lun 30
 * nov al vie 4 dic» across two, in the shared list format.
 */
export function freezeRange(startsOn: string, endsOn: string): string {
  const end = formatListDate(endsOn);
  if (startsOn.slice(0, 7) !== endsOn.slice(0, 7)) return `${formatListDate(startsOn)} al ${end}`;
  const [weekday, day] = formatListDate(startsOn).split(" ");
  return `${weekday} ${day} al ${end}`;
}

/** E9 A: «Pide pausar del lun 9 al dom 15 nov (7 días)», «Pidió …» once decided. */
export function freezeRequestLine(freeze: FreezeReviewDto): string {
  const verb = freeze.state === "requested" ? "Pide" : "Pidió";
  const { endsOn, startsOn } = freeze;
  return `${verb} pausar del ${freezeRange(startsOn, endsOn)} (${freezeDays(startsOn, endsOn)})`;
}

/**
 * Where the Client's plan end stands (walkthrough finding 52) as the review
 * table's row (E9 A): «Vencería · vie 12 feb (antes vie 5 feb)» while
 * requested, or undefined when an older API does not send it.
 */
export function freezePlanEndRow(
  freeze: FreezeReviewDto,
): { label: string; value: string } | undefined {
  const { planEndsOn, planEndsOnAfter, state } = freeze;
  if (planEndsOn === undefined) return undefined;
  const before = formatListDate(planEndsOn);
  const moves =
    (state === "requested" || state === "approved") &&
    planEndsOnAfter !== undefined &&
    planEndsOnAfter !== null;
  if (!moves) return { label: "Vence", value: before };
  return {
    label: state === "requested" ? "Vencería" : "Vence",
    value: `${formatListDate(planEndsOnAfter)} (antes ${before})`,
  };
}

const outcome = (freeze: FreezeReviewDto) =>
  freeze.state === "approved"
    ? "Aprobada"
    : freeze.state === "withdrawn"
      ? "Retirada"
      : "Rechazada";

/**
 * A withdrawal is the Client's own (owner 2026-11-08), unless the server names
 * someone else: a health pause or a voided sale of the studio took it off.
 */
const withdrawnBy = ({ clientName, decidedByName }: FreezeReviewDto) =>
  decidedByName && decidedByName !== clientName ? " por el estudio" : " por la clienta";

/**
 * «Aprobada por Paola Mendoza el dom 8 nov a las 10:15» in La Paz time,
 * dropping what an older API leaves out; undefined while still requested.
 */
export function freezeDecision(freeze: FreezeReviewDto): string | undefined {
  if (freeze.state === "requested") return undefined;
  const by =
    freeze.state === "withdrawn"
      ? withdrawnBy(freeze)
      : freeze.decidedByName
        ? ` por ${freeze.decidedByName}`
        : "";
  const at = freeze.decidedAt
    ? ` el ${formatListDate(freeze.decidedAt)} a las ${formatStartTime(freeze.decidedAt)}`
    : "";
  return `${outcome(freeze)}${by}${at}`;
}

/** «Aprobada · vence el jue 12 feb» (E-D07) or «Rechazada» for a decided list row. */
export function freezeDecidedDetail(freeze: FreezeReviewDto): string {
  // E-D45: a health pause was never asked for; it says who gave it.
  if (freeze.kind === "health") {
    return ["Por salud", freeze.decidedByName && `la dio ${freeze.decidedByName}`]
      .filter(Boolean)
      .join(" · ");
  }
  const after = freeze.planEndsOnAfter;
  if (freeze.state !== "approved" || after === undefined || after === null) return outcome(freeze);
  return `Aprobada · vence el ${formatListDate(after)}`;
}

/**
 * E-D09b, E-D09b4: the notice of a freeze someone else decided while she
 * looked at it, «Aprobada por Patricia el 27 nov», with «Motivo: …» under a
 * refusal; undefined while it is still requested.
 */
export function freezeDecidedNotice(
  freeze: FreezeReviewDto,
): { line: string; reason?: string } | undefined {
  if (freeze.state === "requested") return undefined;
  const firstName = freeze.decidedByName?.trim().split(/\s+/)[0];
  const by =
    freeze.state === "withdrawn" ? withdrawnBy(freeze) : firstName ? ` por ${firstName}` : "";
  // «27 nov»: the list date without its weekday.
  const at = freeze.decidedAt
    ? ` el ${formatListDate(freeze.decidedAt).split(" ").slice(1).join(" ")}`
    : "";
  const line = `${outcome(freeze)}${by}${at}`;
  const reason = freeze.state === "refused" ? freeze.refusalReason?.trim() : undefined;
  return reason ? { line, reason: `Motivo: ${reason}` } : { line };
}
