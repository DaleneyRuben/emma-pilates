import {
  formatDateTime,
  formatListDate,
  type FreezeReviewDto,
  type HealthPauseClassDto,
  type HealthPauseDto,
  type HealthPausePreviewDto,
} from "@pilates/api-contracts";
import {
  addCivilDays,
  boliviaCivilDate,
  type BookingClosure,
  type GlyphName,
} from "@pilates/mobile-core";

import { freezeDays, freezeRange } from "../administrator/freeze-format";
import { isSplit, type WholePause } from "./whole-pause";

/** One row of «Qué va a pasar» (E-C19): what happens and its quiet lines. */
export type EffectRow = { details: string[]; icon: GlyphName; title: string };

/** Nothing when she is back before the studio opens booking. */
export function canBookFromLine(
  endsOn: string,
  closure: BookingClosure | null = null,
): string | undefined {
  const back = addCivilDays(endsOn, 1);
  if (closure !== null && (closure.until === null || back < closure.until)) return undefined;
  return `Puede reservar desde el ${formatListDate(back)}`;
}

/** «Del mar 17 nov al dom 20 dic · 34 días» over the day she can book again. */
export const pauseHeroLines = (
  startsOn: string,
  endsOn: string,
  closure: BookingClosure | null = null,
): string[] => {
  const back = canBookFromLine(endsOn, closure);
  return [
    `Del ${freezeRange(startsOn, endsOn)} · ${freezeDays(startsOn, endsOn)}`,
    ...(back === undefined ? [] : [back]),
  ];
};

const reasons: Record<HealthPauseClassDto["reason"], string | null> = {
  cancelled: null,
  late_cancellation: "Canceló tarde",
  no_show: "Faltó",
  unmarked: "Sin asistencia marcada",
};

const classLine = ({ reason, startsAt }: HealthPauseClassDto) =>
  [formatDateTime(startsAt), reasons[reason]].filter(Boolean).join(" · ");

const freezeRows = ({ freezes }: HealthPausePreviewDto): EffectRow[] =>
  freezes.flatMap(({ effect, endsOn, endsOnAfter, startsOn }): EffectRow[] => {
    const icon = "circlePause" as const;
    const askAgain = [freezeRange(startsOn, endsOn), "Puede volver a pedirla"];
    if (effect === "request_withdrawn") {
      return [{ details: askAgain, icon, title: "Se retira la pausa que pidió" }];
    }
    if (effect === "removed") {
      return [{ details: askAgain, icon, title: "Se quita su pausa de 15 días" }];
    }
    if (effect === "restored") {
      return [
        { details: [freezeRange(startsOn, endsOn)], icon, title: "Vuelve su pausa de 15 días" },
      ];
    }
    if (effect === "shortened" && endsOnAfter !== null) {
      return [
        {
          details: [`Cuenta como usada: ${freezeDays(startsOn, endsOnAfter)}`],
          icon,
          title: `Su pausa de 15 días termina el ${formatListDate(endsOnAfter)}`,
        },
      ];
    }
    return [];
  });

const cancelledTitle = (count: number) =>
  count === 1 ? "Se cancela 1 reserva" : `Se cancelan ${count} reservas`;
const returnedBookingLine = (startsAt: string) => `${formatDateTime(startsAt)} · vuelve a su plan`;

/** Follow-up 348 (E-D09d, E-D10c): what else approving a 15-day pause moves and cancels. */
export function freezeEffectRows(freeze: FreezeReviewDto): EffectRow[] {
  const { cancelledBookings = [], nextPlanStartsOn, nextPlanStartsOnAfter } = freeze;
  const rows: EffectRow[] = [];
  if (nextPlanStartsOn !== undefined && nextPlanStartsOnAfter !== undefined) {
    rows.push({
      details: [`Antes, el ${formatListDate(nextPlanStartsOn)}`],
      icon: "calendar",
      title: `Su próximo plan empieza el ${formatListDate(nextPlanStartsOnAfter)}`,
    });
  }
  if (cancelledBookings.length > 0) {
    rows.push({
      details: cancelledBookings.map(({ startsAt }) => returnedBookingLine(startsAt)),
      icon: "cross",
      title: cancelledTitle(cancelledBookings.length),
    });
  }
  return rows;
}

/**
 * E-C19 to E-C23d: what granting, changing, ending or removing the pause does,
 * only the rows that apply and always in this order (follow-up 347 §7).
 */
export function effectRows(
  preview: HealthPausePreviewDto,
  firstName: string,
  today: string,
): EffectRow[] {
  const { action, cancelledBookings, countedAgain, nextPlans, plan, returnedClasses, waitlists } =
    preview;
  // Ending a pause split between two plans shortens both (R14).
  const plans = [plan, ...(preview.otherPlans ?? [])];
  const lastDay =
    plans
      .map(({ endsOnAfter }) => endsOnAfter)
      .sort()
      .at(-1) ?? plan.endsOnAfter;
  // Ending or removing it is compared with the pause as it stood.
  const before =
    action === "end" ? "Con la pausa completa" : action === "remove" ? "Con la pausa" : "Antes";
  const was = (day: string) => `${before}, el ${formatListDate(day)}`;
  const returned = returnedClasses.length;
  const cancelled = cancelledBookings.length;
  const counted = countedAgain.length;
  const lost = preview.cancelledBookingsNotRestored ?? 0;
  const waiting = waitlists.length;
  const rows: (EffectRow | false)[] = [
    ...plans.map(({ endsOn, endsOnAfter, planName }): EffectRow => ({
      details: [
        // Two of them are told apart by their names.
        ...(plans.length === 1 ? [] : [planName]),
        ...(endsOn === endsOnAfter
          ? []
          : [
              endsOn < today && (action === "grant" || action === "change")
                ? `Había vencido el ${formatListDate(endsOn)}`
                : was(endsOn),
            ]),
      ],
      icon: "calendar",
      title: `El plan vence el ${formatListDate(endsOnAfter)}`,
    })),
    ...nextPlans.map((next): EffectRow => ({
      details: [was(next.startsOn)],
      icon: "calendar",
      title: `${next.startsOn <= today ? "Su plan nuevo" : "Su próximo plan"} empieza el ${formatListDate(next.startsOnAfter)}`,
    })),
    ...freezeRows(preview),
    preview.recoversFounderPlace && {
      details: [],
      icon: "tag",
      title: "Recupera su membresía fundadora",
    },
    returned > 0 && {
      details: returnedClasses.map(classLine),
      icon: "check",
      title: returned === 1 ? "Vuelve 1 clase a su plan" : `Vuelven ${returned} clases a su plan`,
    },
    counted > 0 && {
      details: countedAgain.map(classLine),
      icon: "cross",
      title:
        counted === 1
          ? "1 clase vuelve a contar como usada"
          : `${counted} clases vuelven a contar como usadas`,
    },
    cancelled > 0 && {
      details: cancelledBookings.flatMap(({ startsAt }) => {
        const line = returnedBookingLine(startsAt);
        const past = action !== "grant" && boliviaCivilDate(new Date(startsAt)) > lastDay;
        return past ? [line, "Su plan ya no llega a ese día"] : [line];
      }),
      icon: "cross",
      title: cancelledTitle(cancelled),
    },
    lost > 0 && {
      details: [lost === 1 ? "La clase sigue en su plan" : "Las clases siguen en su plan"],
      icon: "cross",
      title:
        lost === 1 ? "La reserva cancelada no se repone" : "Las reservas canceladas no se reponen",
    },
    waiting > 0 && {
      details: waitlists.map(({ startsAt }) => formatDateTime(startsAt)),
      icon: "clock",
      title: waiting === 1 ? "Sale de 1 lista de espera" : `Sale de ${waiting} listas de espera`,
    },
    preview.notifiesClient && {
      details: ["Sin decir el motivo"],
      icon: "bell",
      title: `Le avisamos a ${firstName}`,
    },
  ];
  return rows.filter((row): row is EffectRow => row !== false);
}

const movedFrom = (pause: Pick<HealthPauseDto, "planEndsOn" | "planEndsOnBefore">) =>
  pause.planEndsOn === pause.planEndsOnBefore ? null : formatListDate(pause.planEndsOnBefore);

/** R20: where a pause two plans share left each of them, told apart by their names. */
export const planEndRows = ({ plans }: Pick<WholePause, "plans">): EffectRow[] =>
  plans.map((plan) => {
    const before = movedFrom(plan);
    return {
      details: [plan.planName, ...(before === null ? [] : [`Antes, el ${before}`])],
      icon: "calendar",
      title: `El plan vence el ${formatListDate(plan.planEndsOn)}`,
    };
  });

/** E-C21, E-C21b: the plan's end, who granted it, who changed it last, when it ended. */
export function pauseFacts(
  pause: HealthPauseDto & Partial<Pick<WholePause, "plans">>,
): [label: string, value: string][] {
  const by = (kind: "changed" | "granted") => {
    const change = pause.changes.findLast((item) => item.kind === kind);
    if (change === undefined) return null;
    return [change.changedByName, formatListDate(change.changedAt)].filter(Boolean).join(" · ");
  };
  const granted = by("granted");
  const changed = by("changed");
  const before = movedFrom(pause);
  const split = isSplit({ plans: pause.plans ?? [] });
  return [
    ...(split
      ? []
      : ([
          [
            "Vence",
            `${formatListDate(pause.planEndsOn)}${before === null ? "" : ` (antes ${before})`}`,
          ],
        ] as [string, string][])),
    ...(granted === null ? [] : ([["La dio", granted]] as [string, string][])),
    ...(changed === null ? [] : ([["La cambió", changed]] as [string, string][])),
    ...(pause.state === "ended"
      ? ([["Terminó", formatListDate(pause.endsOn)]] as [string, string][])
      : []),
  ];
}

export const canEndPause = (pause: HealthPauseDto) =>
  pause.state === "active" || pause.state === "scheduled";

/** Rule 16: until its first day, that day too, the pause is removed, not ended. */
export function endSheetCopy(
  pause: Pick<HealthPauseDto, "startsOn">,
  firstName: string,
  today: string,
): { action: "Quitar pausa" | "Terminar pausa"; line: string; title: string } {
  if (pause.startsOn < today) {
    return {
      action: "Terminar pausa",
      line: `${firstName} puede reservar desde hoy.`,
      title: "¿Terminar la pausa hoy?",
    };
  }
  const when = pause.startsOn === today ? "Empezó hoy." : "Todavía no empezó.";
  return {
    action: "Quitar pausa",
    line: `${when} Su plan queda como antes.`,
    title: "¿Quitar la pausa?",
  };
}

/** Refusals no other dates can solve: trying again, or reading it again, may. */
const notAboutDates: ReadonlySet<string> = new Set([
  "health_pause_access_denied",
  "health_pause_already_ended",
  "health_pause_client_not_found",
  "health_pause_not_found",
  "health_pause_note_invalid",
]);

/**
 * What the API says when it refuses a pause: its own sentence, written to be
 * shown. Null for any other failure, which each step words itself.
 */
export function pauseRefusal(
  body: unknown,
  changing: boolean,
): { dates: boolean; text: string } | null {
  const { code, detail } = (body ?? {}) as { code?: unknown; detail?: unknown };
  if (typeof code !== "string" || !code.startsWith("health_pause_")) return null;
  // E-C22g: a pause already given may still be shortened.
  if (code === "health_pause_payment_observed" && changing) {
    return {
      dates: true,
      text: "Hay un pago por regularizar. Puedes acortar la pausa, no alargarla.",
    };
  }
  if (typeof detail !== "string" || detail === "") return null;
  return { dates: !notAboutDates.has(code), text: detail };
}
