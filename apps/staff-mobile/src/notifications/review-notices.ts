import {
  formatMoney,
  type NotificationDto,
  type NotificationReviewDto,
} from "@pilates/api-contracts";
import { formatCancellationDeadline, formatNotificationTime } from "@pilates/mobile-core";

import { tied } from "../ui/tied";
import { noticeWords } from "./notice-lines";

/** R10: what happened, the facts under it, then the moment. */
export type NoticeLine = { detail: string; time: string; title: string };

const weekdays = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
const months = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

// «Del lun 23 al dom 29 nov» (E-F07): the month once when both days share it.
function freezeDays(startsOn: string | null, endsOn: string | null): string | null {
  if (startsOn === null || endsOn === null) return null;
  const start = new Date(`${startsOn}T12:00:00.000Z`);
  const end = new Date(`${endsOn}T12:00:00.000Z`);
  const day = (date: Date) => `${weekdays[date.getUTCDay()]} ${date.getUTCDate()}`;
  const month = (date: Date) => months[date.getUTCMonth()];
  return start.getUTCMonth() === end.getUTCMonth()
    ? `Del ${day(start)} al ${day(end)} ${month(end)}`
    : `Del ${day(start)} ${month(start)} al ${day(end)} ${month(end)}`;
}

export const firstName = (name: string | null) => (name ?? "").trim().split(/\s+/)[0] ?? "";

const verbs: Record<NotificationReviewDto["outcome"], string> = {
  approved: "aprobado",
  pending: "por revisar",
  rejected: "rechazado",
  withdrawn: "retirado",
};

// «Pausa» is feminine; «Pago» keeps the words above.
const freezeVerbs: typeof verbs = {
  approved: "aprobada",
  pending: "por revisar",
  rejected: "rechazada",
  withdrawn: "retirada",
};

// E-F07 «Pausa · 14 al 20 dic»: no weekdays, the month once when shared.
function shortDays(startsOn: string | null, endsOn: string | null): string | null {
  if (startsOn === null || endsOn === null) return null;
  const start = new Date(`${startsOn}T12:00:00.000Z`);
  const end = new Date(`${endsOn}T12:00:00.000Z`);
  const month = (date: Date) => months[date.getUTCMonth()];
  const first =
    start.getUTCMonth() === end.getUTCMonth()
      ? `${start.getUTCDate()}`
      : `${start.getUTCDate()} ${month(start)}`;
  return tied(`${first} al ${end.getUTCDate()} ${month(end)}`);
}

/**
 * E-F07: the round 2 reviews. Their structured lines need BG-8, so until then
 * they sit on top of «Por revisar» with the notice's own words.
 */
const plainReviewTypes: ReadonlySet<string> = new Set([
  "attendance_review",
  "day_off_requested",
  "sale_mistake_reported",
]);

/**
 * AFT-027 (E-F07p): «Sueldos por pagar · Bs 880» and «Andrea Suárez · 1–15
 * dic» lead «Por revisar», each with what it is for over whose it is (R10).
 */
const salaryReviewTypes: ReadonlySet<string> = new Set(["salaries_due", "salary_held"]);

/** V07-04: when a receipt still to confirm lapses; null once it has, or if it never does. */
function lapsesAt({ review }: NotificationDto, now: Date): Date | null {
  if (review?.outcome !== "pending" || !review.expiresAt) return null;
  const expiresAt = new Date(review.expiresAt);
  return expiresAt > now ? expiresAt : null;
}

/**
 * Walkthrough n.º 12 (E-F07): the Administrator's receipt and Freeze
 * notices, no longer grouped: pending ones on top, decided ones below, and
 * every other notice as before. A server without `review` keeps the old rows.
 * V07-04: a payment about to lapse leads them all, the soonest first.
 */
export function splitStaffNotices(
  items: readonly NotificationDto[],
  now: Date,
): {
  pending: NotificationDto[];
  decided: NotificationDto[];
  rest: NotificationDto[];
} {
  const lapsing: { at: number; item: NotificationDto }[] = [];
  const salaries: NotificationDto[] = [];
  const plain: NotificationDto[] = [];
  const pending: NotificationDto[] = [];
  const decided: NotificationDto[] = [];
  const rest: NotificationDto[] = [];
  for (const item of items) {
    const lapse = lapsesAt(item, now);
    if (lapse !== null) lapsing.push({ at: lapse.getTime(), item });
    // E-F33: a health pause the Coordinator gave; there is nothing to decide, only to read.
    else if (item.type === "client_plan_pause") (item.readAt ? decided : plain).push(item);
    else if (salaryReviewTypes.has(item.type))
      (item.resolved === true ? decided : salaries).push(item);
    else if (plainReviewTypes.has(item.type)) (item.resolved === true ? decided : plain).push(item);
    else if (item.review === undefined || item.review === null) rest.push(item);
    else if (item.review.outcome === "pending") pending.push(item);
    else decided.push(item);
  }
  const first = lapsing.sort((a, b) => a.at - b.at).map(({ item }) => item);
  return { pending: [...first, ...salaries, ...plain, ...pending], decided, rest };
}

/** «Sueldo sin revisar» over whose it is and why, the server's two lines turned round. */
function heldSalaryWords({ message, title }: NotificationDto) {
  const [held = message, ...why] = message.split(" · ");
  return { title: held, detail: [title, ...why].join(" · ") };
}

/** The lines of a review notice (E-F07, R10). */
export function reviewLine(notification: NotificationDto, now: Date): NoticeLine {
  const review = notification.review;
  const sent = formatNotificationTime(notification.createdAt, now);
  if (review === undefined || review === null) {
    const words =
      notification.type === "salary_held"
        ? heldSalaryWords(notification)
        : noticeWords(notification);
    return { title: words.title, detail: words.detail ?? "", time: sent };
  }
  const amount = review.amountCentavos === null ? null : formatMoney(review.amountCentavos);
  const payment = review.subject === "payment";
  const facts = (...last: (string | null)[]) =>
    [review.clientName, ...last].filter(Boolean).join(" · ");
  if (review.outcome === "pending") {
    const lapse = lapsesAt(notification, now);
    return payment
      ? {
          title: "Comprobante por revisar",
          detail: facts(review.planName, amount),
          time: lapse === null ? sent : `Vence ${formatCancellationDeadline(lapse, now)} · ${sent}`,
        }
      : {
          title: "Pausa por revisar",
          detail: facts(review.planName, shortDays(review.startsOn, review.endsOn)),
          time: sent,
        };
  }
  // E-F07a: a payment is «confirmado»; a withdrawal names nobody.
  const verb = !payment
    ? freezeVerbs[review.outcome]
    : review.outcome === "approved"
      ? "confirmado"
      : verbs[review.outcome];
  // One that expired on its own was decided by nobody (audit 2-176).
  const decider = firstName(review.decidedByName);
  const by = review.outcome === "withdrawn" || decider === "" ? verb : `${verb} por ${decider}`;
  return {
    title: `${payment ? "Pago" : "Pausa"} ${by}`,
    detail: payment
      ? facts(review.planName, amount)
      : facts(freezeDays(review.startsOn, review.endsOn) ?? review.planName),
    time: review.decidedAt === null ? sent : formatNotificationTime(review.decidedAt, now),
  };
}

const typeWords = { other: "Otro", problem: "Problema", suggestion: "Sugerencia" } as const;
const appWords = { client: "App de clientas", staff: "App del personal" } as const;

/** Walkthrough n.º 11 (E-F20): who wrote a comment and how it begins. */
export function feedbackLine(
  notification: NotificationDto,
  now: Date,
): Pick<NoticeLine, "detail" | "title"> {
  const feedback = notification.feedback;
  if (feedback === undefined || feedback === null) {
    return {
      title: notification.message,
      detail: formatNotificationTime(notification.createdAt, now),
    };
  }
  return {
    title: `${feedback.authorName} · ${typeWords[feedback.type]}: «${feedback.excerpt}»`,
    detail: `${appWords[feedback.app]} · ${formatNotificationTime(notification.createdAt, now)}`,
  };
}
