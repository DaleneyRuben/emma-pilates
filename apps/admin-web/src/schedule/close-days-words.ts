import { formatListDate } from "@pilates/api-contracts";
import { parseCivilDate } from "../components/form/civil-date";
import { Bell, CalendarDays, User, type Icon } from "../components/ui/icons";

// «Cerrar días» (owner, 2026-12-23): why the studio closes, what is going to
// happen and what was done, in the words of the approved drawing.

export type ClosureReason = "blockades" | "holiday" | "repairs" | "other";

export const closureReasons: readonly [ClosureReason, string][] = [
  ["blockades", "Bloqueos"],
  ["holiday", "Feriado"],
  ["repairs", "Arreglos en el estudio"],
  ["other", "Otro motivo"],
];

/** What closing those days touches. */
export type ClosureEffect = {
  sessions: number;
  bookings: number;
  /** Plans that would gain the days. */
  plans: number;
  evaluations: number;
};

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

/** A holiday was announced; with another branch open they can still go. */
export const startsAddingDays = (
  reason: ClosureReason,
  anotherBranchOpen: boolean,
): boolean => reason !== "holiday" && !anotherBranchOpen;

export type EffectLine = { icon: Icon; title: string; note: string };

/** «Qué va a pasar», one line for each thing that does. */
export const effectLines = (
  effect: ClosureEffect,
  days: number,
  addsDays: boolean,
): EffectLine[] => {
  const { sessions, bookings, evaluations } = effect;
  const plans = addsDays ? effect.plans : 0;
  const lines: (EffectLine | false)[] = [
    sessions > 0 && {
      icon: CalendarDays,
      title: `${sessions === 1 ? "Se cancela" : "Se cancelan"} ${count(sessions, "clase", "clases")}`,
      note:
        bookings === 0
          ? sessions === 1
            ? "No tiene reservas"
            : "No tienen reservas"
          : `${count(bookings, "reserva vuelve", "reservas vuelven")} a su plan`,
    },
    plans > 0 && {
      icon: CalendarDays,
      title: `${count(plans, "plan gana", "planes ganan")} ${closingDays(days)}`,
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
  effect: ClosureEffect,
  days: number,
  addedDays: boolean,
): string => {
  const { sessions } = effect;
  const plans = addedDays ? effect.plans : 0;
  const parts = [
    sessions > 0 &&
      `${sessions === 1 ? "Se canceló" : "Se cancelaron"} ${count(sessions, "clase", "clases")}`,
    plans > 0 &&
      `${count(plans, "plan ganó", "planes ganaron")} ${closingDays(days)}`,
  ].filter((part) => part !== false);
  return parts.length === 0
    ? "No había clases que cancelar."
    : `${parts.join(" y ")}.`;
};
