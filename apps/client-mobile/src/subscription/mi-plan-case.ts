import type {
  ClientSubscriptionDto,
  ClientSubscriptionSummaryDto,
  StudioRulesDto,
} from "@pilates/api-contracts";
import {
  agendaDayChipLabel,
  boliviaCivilDate,
  bookingClosedUntil,
  formatStartTime,
  planToStart,
} from "@pilates/mobile-core";

import { guestPassCopy } from "../home/guest-pass-copy";
import { formatCivilDate } from "../home/home-format";
import { planCount } from "../home/plan-classes";
import {
  bookingOpensForPlan,
  bookingOpensLine,
  planToStartLabel,
  startsOnLine,
} from "../home/plan-to-start-card";
import { freezeCardState } from "./freeze-card-state";
import { civilDaysBetween } from "./freeze-window";
import { awaitsReceipt, pausedPlanLabel } from "./pause-copy";

/** Owner, 2026-12-24: «Por vencer», and renewing as the button, from five days before the end. */
const endingDays = 5;

export const endsSoon = (endsOn: string, today: string): boolean =>
  civilDaysBetween(today, endsOn) <= endingDays;

/** What the solid button does; «opens» and «review» are words in its place. */
export type MiPlanAction =
  | { kind: "book" | "bookFree" | "buy" | "none" | "regularize" | "renew" | "review" }
  | { kind: "opens"; line: string };

/** The list under it, in its order. */
export type MiPlanRow = "book" | "buy" | "freeze" | "next" | "pause" | "renew";

export type MiPlanRing = {
  /** A guest's class: its day takes the place of the count. */
  day?: { hour: string; number: string; weekday: string };
  left: number;
  of: number;
  words: string;
};

export type MiPlanCase = {
  action: MiPlanAction;
  details: [string, string][];
  lines: string[];
  renewNote: string | null;
  ring: MiPlanRing;
  rows: MiPlanRow[];
  /** Beside «Mi plan»; none for a free class or an observed payment. */
  state: string | null;
  title: string;
};

const classesLeft = (left: number) => (left === 1 ? "clase restante" : "clases restantes");

/** «33 del plan + 2 de regalo (campaña)»: where the extra classes come from. */
function giftsLine(breakdown: string, extraLine: string | null | undefined): string {
  const origins = extraLine?.split(" · ").slice(1) ?? [];
  return origins.length === 0 ? breakdown : `${breakdown} (${origins.join(", ").toLowerCase()})`;
}

function endLine(endsOn: string, today: string): string {
  const days = civilDaysBetween(today, endsOn);
  if (days > endingDays) return `Vence el ${formatCivilDate(endsOn)}`;
  if (days <= 0) return "Termina hoy";
  return days === 1 ? "Termina mañana" : `Termina en ${days} días`;
}

/** Booking in a Plan: now, or the line that says from when. */
function bookFrom(startsOn: string, rules: StudioRulesDto | undefined, today: string) {
  const opensOn = bookingOpensForPlan(startsOn, rules);
  return opensOn !== null && opensOn <= today
    ? ({ kind: "book" } as const)
    : ({ kind: "opens", line: bookingOpensLine(opensOn) } as const);
}

const term = (plan: ClientSubscriptionSummaryDto): [string, string][] => [
  ["Empieza", formatCivilDate(plan.startsOn)],
  ["Vence", formatCivilDate(plan.endsOn)],
];

function countRing(plan: ClientSubscriptionSummaryDto): MiPlanRing {
  const { left, of } = planCount(plan, "active");
  return { left, of, words: classesLeft(left) };
}

/**
 * «Mi plan» for a Plan in force (owner, 2026-12-24, option 7B): one ring and
 * one solid button. An observed payment is regularized first; paused, nothing
 * is booked; without classes or with five days or fewer she renews; otherwise
 * she books. With the next Plan paid she never renews.
 */
export function miPlanCase({
  booked,
  recommendation,
  rules,
  today,
  view,
}: {
  /** She holds her free class (`useGuestClassState`). */
  booked: boolean;
  recommendation: string | null;
  rules: StudioRulesDto | undefined;
  today: string;
  view: ClientSubscriptionDto;
}): MiPlanCase {
  const plan = view.subscription!;
  const next = view.nextSubscription ?? null;
  const deadline = view.founderRenewalDeadline ?? null;
  const renewNote =
    deadline === null
      ? null
      : `Renueva antes del ${formatCivilDate(deadline)} y mantienes tu 15 % de descuento.`;
  const started: [string, string] = ["Empezó", formatCivilDate(plan.startsOn)];
  const ended: [string, string] = ["Vence", formatCivilDate(plan.endsOn)];
  const closed = bookingClosedUntil(rules) !== null;

  const guest = guestPassCopy(view, booked);
  if (guest !== null) {
    const classAt = plan.guestPass?.usedClassStartsAt ?? null;
    const base = { renewNote: null, state: null, title: guest.title };
    if (classAt === null) {
      return {
        ...base,
        action: closed ? { kind: "opens", line: bookingOpensLine(null) } : { kind: "bookFree" },
        details: [started],
        lines: [guest.note],
        ring: { left: 1, of: 1, words: "clase gratis" },
        rows: next === null ? ["buy"] : ["next"],
      };
    }
    // Once used, the Plan she bought takes its place.
    if (next !== null && !booked) {
      return {
        action: bookFrom(next.startsOn, rules, today),
        details: term(next),
        lines: [startsOnLine(next.startsOn), guest.note],
        renewNote: null,
        ring: countRing(next),
        rows: [],
        state: planToStartLabel,
        title: next.planName,
      };
    }
    const { day, weekday } = agendaDayChipLabel(boliviaCivilDate(new Date(classAt)));
    return {
      ...base,
      action: next === null ? { kind: "buy" } : bookFrom(next.startsOn, rules, today),
      details: [started, ended],
      lines: [],
      ring: {
        day: {
          hour: formatStartTime(classAt),
          number: String(day),
          weekday: weekday.toLowerCase(),
        },
        left: booked ? 1 : 0,
        of: 1,
        words: "",
      },
      rows: next === null ? [] : ["next"],
    };
  }

  const { breakdown } = planCount(plan, "active");
  const gifts = breakdown === null ? [] : [giftsLine(breakdown, plan.extraClassesLine)];
  const ring = countRing(plan);
  const freeze = view.freeze == null ? null : freezeCardState(view.freeze, today);
  const freezeRow: MiPlanRow[] = freeze === null ? [] : ["freeze"];
  const pauseRow: MiPlanRow[] =
    view.pause == null && view.canRequestFreeze === true ? ["pause"] : [];

  if (planToStart(view) !== null) {
    return {
      action:
        view.pause == null
          ? bookFrom(plan.startsOn, rules, today)
          : { kind: awaitsReceipt(view.pause) ? "regularize" : "review" },
      details: term(plan),
      lines: [...gifts, startsOnLine(plan.startsOn)],
      renewNote: null,
      ring,
      rows: [...freezeRow, ...pauseRow],
      state: view.pause == null ? planToStartLabel : null,
      title: plan.planName,
    };
  }

  const paused = freeze === "running";
  const ending = endsSoon(plan.endsOn, today);
  const action = ((): MiPlanAction => {
    if (view.pause != null) return { kind: awaitsReceipt(view.pause) ? "regularize" : "review" };
    if ((ring.left === 0 || ending) && next === null) return { kind: "renew" };
    if (paused) return { kind: "none" };
    if (ring.left === 0 && next !== null) return bookFrom(next.startsOn, rules, today);
    return closed ? { kind: "opens", line: bookingOpensLine(null) } : { kind: "book" };
  })();
  const canRenew = view.pause == null && next === null;
  const bookRow = action.kind === "renew" && ring.left > 0 && !paused && !closed;
  return {
    action,
    details: [
      ...(recommendation === null ? [] : [["Recomendado", recommendation] as [string, string]]),
      started,
      // «Termina en 3 días» names no day, and only the booking row does.
      ...(ending && !bookRow ? [ended] : []),
    ],
    lines: [...gifts, endLine(plan.endsOn, today)],
    renewNote: canRenew ? renewNote : null,
    ring,
    rows: [
      ...freezeRow,
      ...(next === null ? [] : (["next"] as const)),
      ...(bookRow ? (["book"] as const) : []),
      ...(canRenew && action.kind !== "renew" ? (["renew"] as const) : []),
      ...pauseRow,
    ],
    state: view.pause != null ? null : paused ? pausedPlanLabel : ending ? "Por vencer" : "Activo",
    title: plan.planName,
  };
}
