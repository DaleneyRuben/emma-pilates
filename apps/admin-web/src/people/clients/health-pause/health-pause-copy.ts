import {
  formatListDate,
  type ClientHealthPausesDto,
  type HealthPauseDto,
  type StudioRulesDto,
} from "@pilates/api-contracts";
import { isApiError } from "../../../api/problem";
import type { AdminRole } from "../../../session/admin-role";
import { addDays } from "../../../lib/bolivia-time";

export const noteReaders = "Solo la ven administración y coordinación.";
export const noteMaxLength = 500;

export const firstNameOf = (name: string): string =>
  name.trim().split(/\s+/)[0] ?? "";

/** Booking ADR-0022: false when she is back before the studio opens booking. */
export const canBookOn = (
  day: string,
  rules: StudioRulesDto | undefined,
): boolean =>
  rules?.bookingOpen !== false ||
  rules.openingDate == null ||
  day >= rules.openingDate;

export const canBookFromLine = (
  endsOn: string,
  rules?: StudioRulesDto,
): string | null => {
  const back = addDays(endsOn, 1);
  return canBookOn(back, rules)
    ? `Puede reservar desde el ${formatListDate(back)}.`
    : null;
};

/** Running, or still to start: what the file shows and lets change. */
export const isLivePause = (pause: HealthPauseDto): boolean =>
  pause.state === "active" || pause.state === "scheduled";

/** Why no pause can be given, and who can solve it. */
export function blockedLine(
  blocker: NonNullable<ClientHealthPausesDto["blocker"]>,
  role: AdminRole,
): string {
  switch (blocker) {
    case "health_pause_no_classes_left":
      return "No le quedan clases en este plan.";
    case "health_pause_no_plan":
      return "No tiene un plan pagado.";
    case "health_pause_payment_observed":
      return role === "administrator"
        ? "Hay un pago por regularizar. Resuélvelo primero."
        : "Hay un pago por regularizar. Lo resuelve la administradora.";
  }
}

/** Someone changed it meanwhile: its new version must be read at once. */
export const wasChanged = (error: unknown): boolean =>
  isApiError(error) && error.code === "health_pause_changed";

/**
 * The rules for the first day. Moving a pause that already covers the last
 * class she attended (a mark corrected later) is the API's to decide.
 */
export const rulesFor = (
  rules: ClientHealthPausesDto,
  pause: HealthPauseDto | undefined,
): ClientHealthPausesDto =>
  pause !== undefined &&
  rules.lastAttendedOn !== null &&
  rules.lastAttendedOn >= pause.startsOn
    ? { ...rules, lastAttendedOn: null }
    : rules;

type DateRules = Pick<
  ClientHealthPausesDto,
  "lastAttendedOn" | "earliestStartsOn"
>;

const attendedLine = (day: string) =>
  `Vino a clase el ${formatListDate(day)}. Elige otro primer día.`;
const tooEarlyLine = (day: string) =>
  `Antes del ${formatListDate(day)}, solo la administradora puede empezarla.`;

/** The first day the calendar offers, and why not one before it. */
export function firstDayLimit({
  lastAttendedOn,
  earliestStartsOn,
}: DateRules): {
  min?: string;
  minReason?: string;
} {
  const afterClass =
    lastAttendedOn === null ? null : addDays(lastAttendedOn, 1);
  if (
    lastAttendedOn !== null &&
    afterClass !== null &&
    (earliestStartsOn === null || afterClass >= earliestStartsOn)
  ) {
    return { min: afterClass, minReason: attendedLine(lastAttendedOn) };
  }
  return earliestStartsOn === null
    ? {}
    : { min: earliestStartsOn, minReason: tooEarlyLine(earliestStartsOn) };
}

/** What is wrong with the first day; a pause may always keep the one it has. */
export function firstDayProblem(
  startsOn: string,
  rules: DateRules,
  kept: string | undefined,
): string | null {
  if (startsOn === kept) return null;
  const { min, minReason } = firstDayLimit(rules);
  return min !== undefined && minReason !== undefined && startsOn < min
    ? minReason
    : null;
}

/** 347, rule 31: yesterday at the earliest, and never before the first day. */
export function lastDayLimit(
  startsOn: string | null,
  today: string,
): { min: string; minReason: string } {
  const yesterday = addDays(today, -1);
  return startsOn !== null && startsOn > yesterday
    ? {
        min: startsOn,
        minReason: "El último día no puede ser anterior al primero.",
      }
    : {
        min: yesterday,
        minReason: "El último día de la pausa puede ser ayer o después.",
      };
}

/** Refusals that no other dates solve. */
const notAboutDates: ReadonlySet<string> = new Set([
  "health_pause_access_denied",
  "health_pause_already_ended",
  "health_pause_client_not_found",
  "health_pause_not_found",
  "health_pause_note_invalid",
]);

/**
 * Why the API refused a pause: its own sentence, written to be shown. Null
 * for any other failure, which each step words itself.
 */
export function pauseRefusal(
  error: unknown,
  changing: boolean,
): { aboutDates: boolean; text: string } | null {
  if (!isApiError(error) || !error.code.startsWith("health_pause_")) {
    return null;
  }
  // A pause already given may still be made shorter.
  if (error.code === "health_pause_payment_observed" && changing) {
    return {
      aboutDates: true,
      text: "Hay un pago por regularizar. Puedes acortar la pausa, no alargarla.",
    };
  }
  const { detail } = error.problem;
  return detail === undefined
    ? null
    : { aboutDates: !notAboutDates.has(error.code), text: detail };
}

/** 347, rule 16: until its first day, that day too, it is removed, not ended. */
export function endCopy(
  pause: Pick<HealthPauseDto, "startsOn">,
  clientFirstName: string,
  today: string,
): { removes: boolean; action: string; title: string; line: string } {
  if (pause.startsOn < today) {
    return {
      removes: false,
      action: "Terminar pausa",
      title: "¿Terminar la pausa hoy?",
      line: `${clientFirstName} puede reservar desde hoy.`,
    };
  }
  const when = pause.startsOn === today ? "Empezó hoy." : "Todavía no empezó.";
  return {
    removes: true,
    action: "Quitar pausa",
    title: "¿Quitar la pausa?",
    line: `${when} Su plan queda como antes.`,
  };
}

/** «Ana Méndez · vie 27 nov»: who gave it, or changed it last. */
export function lastChangeBy(
  pause: HealthPauseDto,
  kind: "granted" | "changed",
): string | null {
  const change = pause.changes.filter((item) => item.kind === kind).at(-1);
  if (change === undefined) return null;
  return [change.changedByName, formatListDate(change.changedAt)]
    .filter(Boolean)
    .join(" · ");
}
