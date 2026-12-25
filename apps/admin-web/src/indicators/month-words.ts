import type { MonthKpisDto } from "@pilates/api-contracts";
import { monthName } from "../lib/bolivia-time";

/** 9F: a month said as people say it. */
export type MonthWords = {
  /** The month that is still running. */
  current: boolean;
  /** «este mes» or «en octubre». */
  when: string;
  /** «octubre». */
  name: string;
};

export const monthWords = (month: string, latest: string): MonthWords => {
  const name = monthName(month);
  const current = month === latest;
  return { current, name, when: current ? "este mes" : `en ${name}` };
};

/** Over this many, dots say less than the number. */
const mostDots = 30;

type Places = { full: number; half: boolean; lines: [string, string] };

/** Of every ten places, how many were booked. */
export function placesWords(
  { sessionsHeld, occupancyPercent }: MonthKpisDto,
  { when }: MonthWords,
): Places {
  if (sessionsHeld === 0) {
    return { full: 0, half: false, lines: ["No se dieron clases", when] };
  }
  // One place of ten would be too many: said of a hundred, or as none.
  if (occupancyPercent < 5) {
    return {
      full: 0,
      half: false,
      lines:
        occupancyPercent === 0
          ? ["No se reservó", "ningún lugar"]
          : [
              "De cada 100 lugares,",
              occupancyPercent === 1
                ? "1 se reservó"
                : `${occupancyPercent} se reservaron`,
            ],
    };
  }
  if (occupancyPercent >= 100) {
    return {
      full: 10,
      half: false,
      lines: ["Todos los lugares", "se reservaron"],
    };
  }
  if (occupancyPercent >= 95) {
    return {
      full: 9,
      half: true,
      lines: ["Casi todos los lugares", "se reservaron"],
    };
  }
  const full = Math.round(occupancyPercent / 10);
  return {
    full,
    half: false,
    lines: [
      "De cada 10 lugares,",
      full === 1 ? "1 se reservó" : `${full} se reservaron`,
    ],
  };
}

export const clientsWords = (
  { activeClients }: MonthKpisDto,
  { when }: MonthWords,
): [string, string] => [
  activeClients === 1 ? "clienta tuvo plan" : "clientas tuvieron plan",
  when,
];

type Renewals = {
  /** Written large; dots stand for the plans when there is none. */
  figure: string | null;
  renewed: number;
  ended: number;
  lines: [string, string];
};

/** Of the plans that ended, how many went on with another. */
export function renewalWords(
  { renewedClients, renewalBase }: MonthKpisDto,
  { current, when }: MonthWords,
): Renewals {
  const one = renewalBase === 1;
  const ends = current
    ? one
      ? "termina"
      : "terminan"
    : one
      ? "terminó"
      : "terminaron";
  const plans = one ? "plan" : "planes";
  const counts = { renewed: renewedClients, ended: renewalBase ?? 0 };
  // An older server does not say how many ended.
  if (renewalBase === undefined) {
    return { ...counts, figure: "—", lines: [`${plans} ${ends}`, when] };
  }
  if (renewalBase === 0) {
    return { ...counts, figure: "0", lines: [`${plans} ${ends}`, when] };
  }
  if (renewalBase > mostDots) {
    return {
      ...counts,
      figure: `${renewedClients} de ${renewalBase}`,
      lines: [
        `${plans} que ${ends} ${when}`,
        renewedClients === 1 ? "siguió con otro" : "siguieron con otro",
      ],
    };
  }
  return {
    ...counts,
    figure: null,
    lines: [
      `De ${renewalBase} ${plans} que ${ends},`,
      renewedClients === 1
        ? "1 siguió con otro"
        : `${renewedClients} siguieron con otro`,
    ],
  };
}

/** «En noviembre se dieron 84 clases.» and the ones too few booked. */
export function classesWords(
  { sessionsHeld, minimumCancellations }: MonthKpisDto,
  { name }: MonthWords,
): { held: string; cancelled: string | null } {
  const held =
    sessionsHeld === 0
      ? `No se dieron clases en ${name}.`
      : sessionsHeld === 1
        ? `En ${name} se dio 1 clase.`
        : `En ${name} se dieron ${sessionsHeld} clases.`;
  if (minimumCancellations === 0) return { held, cancelled: null };
  const one = minimumCancellations === 1;
  const which =
    sessionsHeld === 0
      ? String(minimumCancellations)
      : one
        ? "Otra"
        : `Otras ${minimumCancellations}`;
  return {
    held,
    cancelled: `${which} se ${one ? "canceló" : "cancelaron"} porque hubo pocas reservas.`,
  };
}
