import {
  formatListDate,
  type CloseStudioDto,
  type StudioClosureDto,
  type StudioClosurePreviewDto,
} from "@pilates/api-contracts";
import { parseCivilDate } from "../components/form/civil-date";
import {
  Bell,
  CalendarDays,
  CalendarX,
  User,
  type Icon,
} from "../components/ui/icons";

// «Cerrar días» (owner, 2026-12-23): why the studio closes, what is going to
// happen and what was done, in the words of the approved drawing.

export type ClosureReason = CloseStudioDto["reason"];

export const closureReasons: readonly [ClosureReason, string][] = [
  ["blockades", "Bloqueos"],
  ["holiday", "Feriado"],
  ["repairs", "Arreglos en el estudio"],
  ["other", "Otro motivo"],
];

const count = (n: number, one: string, many: string): string =>
  `${n} ${n === 1 ? one : many}`;

/** «3 días». */
export const closingDays = (days: number): string => count(days, "día", "días");

/** Both ends included; null until they are two dates in order. */
export const closedDays = (from: string, to: string): number | null => {
  const [first, last] = [parseCivilDate(from), parseCivilDate(to)];
  if (first === null || last === null || last < first) return null;
  return (Date.parse(last) - Date.parse(first)) / 86_400_000 + 1;
};

/** «Cerramos del lun 30 nov al mié 2 dic». */
export const closedTitle = (from: string, to: string): string =>
  from === to
    ? `Cerramos el ${formatListDate(from)}`
    : `Cerramos del ${formatListDate(from)} al ${formatListDate(to)}`;

/**
 * A holiday was announced; with another branch open they can still go; and
 * an earlier closure may already have given them all.
 */
export const startsAddingDays = (
  reason: ClosureReason | "",
  preview: Pick<
    StudioClosurePreviewDto,
    "anotherBranchOpen" | "daysToAdd"
  > | null,
): boolean =>
  reason !== "holiday" &&
  (preview === null || (!preview.anotherBranchOpen && preview.daysToAdd > 0));

export type EffectLine = { icon: Icon; title: string; note: string };

/** «Qué va a pasar», one line for each thing that does. */
export const effectLines = (
  preview: Omit<StudioClosurePreviewDto, "anotherBranchOpen">,
  addsDays: boolean,
): EffectLine[] => {
  const { classes, bookings, evaluations } = preview;
  const plans = addsDays ? preview.plansGainingDays : 0;
  const lines: (EffectLine | false)[] = [
    classes > 0 && {
      icon: CalendarX,
      title: `${classes === 1 ? "Se cancela" : "Se cancelan"} ${count(classes, "clase", "clases")}`,
      note:
        bookings === 0
          ? classes === 1
            ? "No tiene reservas"
            : "No tienen reservas"
          : `${count(bookings, "reserva vuelve", "reservas vuelven")} a su plan`,
    },
    plans > 0 && {
      icon: CalendarDays,
      title: `${count(plans, "plan gana", "planes ganan")} ${closingDays(preview.daysToAdd)}`,
      note: "El plan que sigue también se mueve",
    },
    evaluations > 0 && {
      icon: User,
      title: `${evaluations === 1 ? "Se cancela" : "Se cancelan"} ${count(evaluations, "evaluación", "evaluaciones")} de nutrición`,
      note: `${evaluations === 1 ? "Puede" : "Pueden"} elegir otro día`,
    },
    (bookings > 0 || plans > 0 || evaluations > 0) && {
      icon: Bell,
      title: `Un solo aviso a ${plans > 0 ? "cada clienta" : "quien tenía reserva"}`,
      note: "Después te decimos a quién escribirle",
    },
  ];
  return lines.filter((line) => line !== false);
};

/** «Se cancelaron 11 clases y 41 planes ganaron 3 días.» */
export const closedSummary = (
  closure: Pick<
    StudioClosureDto,
    | "cancelledClasses"
    | "cancelledEvaluations"
    | "daysAdded"
    | "plansGainingDays"
  >,
): string => {
  const { cancelledClasses, cancelledEvaluations, daysAdded } = closure;
  const plans = daysAdded > 0 ? closure.plansGainingDays : 0;
  const cancelled = [
    cancelledClasses > 0 && count(cancelledClasses, "clase", "clases"),
    // The classes speak for the rest, as drawn.
    cancelledClasses === 0 &&
      cancelledEvaluations > 0 &&
      `${count(cancelledEvaluations, "evaluación", "evaluaciones")} de nutrición`,
  ].find((part) => part !== false);
  const one = (cancelledClasses || cancelledEvaluations) === 1;
  const parts = [
    cancelled !== undefined &&
      `${one ? "Se canceló" : "Se cancelaron"} ${cancelled}`,
    plans > 0 &&
      `${count(plans, "plan ganó", "planes ganaron")} ${closingDays(daysAdded)}`,
  ].filter((part) => part !== false);
  return parts.length === 0
    ? "No había clases que cancelar."
    : `${parts.join(" y ")}.`;
};
