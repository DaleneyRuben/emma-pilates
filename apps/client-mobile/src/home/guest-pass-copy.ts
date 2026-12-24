import type { ClientSubscriptionDto } from "@pilates/api-contracts";
import { agendaDayChipLabel, boliviaCivilDate, formatStartTime } from "@pilates/mobile-core";

import { formatCivilDate } from "./home-format";

export type GuestPassCopy = {
  eyebrow?: string;
  title: string;
  note: string;
  /** Beside the note: a calendar for a class to come, a clock once it is over (C12g), «info» beside a paid Plan (C12k3). */
  icon: "calendar" | "clock" | "info";
  /** What the card's one action does next. */
  next: "book" | "detail" | "purchase";
  /** Who invited her, on the unused pass (walkthrough n.º 19, C02f). */
  invitedBy?: { firstName: string; initials: string };
};

/**
 * Her free class is booked and still ahead. Until it is over Inicio shows only
 * that class, never «Clase de invitada usada» (2026-12-24).
 */
export function guestClassAhead(view: Pick<ClientSubscriptionDto, "subscription">, now: Date) {
  const startsAt = view.subscription?.guestPass?.usedClassStartsAt ?? null;
  return startsAt !== null && new Date(startsAt) > now;
}

/**
 * Walkthrough n.º 56, 57 and 60: a Guest Pass reads as one free class, never
 * as a Plan with 0 classes left; booked or used, it names the class; and once she
 * has bought a Plan, that Plan takes its place. Inicio and Mi plan share these
 * lines. An expired pass is an ordinary expired Plan.
 */
export function guestPassCopy(
  view: Pick<ClientSubscriptionDto, "status" | "subscription" | "nextSubscription">,
  now = new Date(),
): GuestPassCopy | null {
  const subscription = view.subscription;
  const pass = subscription?.guestPass;
  if (subscription == null || pass === undefined || view.status === "expired") return null;
  if (pass.usedClassStartsAt === null) {
    return {
      title: "Tu clase gratis de invitada",
      note: `Úsala antes del ${formatCivilDate(subscription.endsOn)}`,
      icon: "calendar",
      // C02f: the card books the free class straight away.
      next: "book",
      ...(pass.hostFirstName === undefined
        ? {}
        : {
            invitedBy: { firstName: pass.hostFirstName, initials: pass.hostInitials ?? "" },
          }),
    };
  }
  const { weekday, day } = agendaDayChipLabel(boliviaCivilDate(new Date(pass.usedClassStartsAt)));
  const classTime = `${weekday} ${day}, ${formatStartTime(pass.usedClassStartsAt)}`;
  const next = view.nextSubscription;
  // Only Mi plan says it: Inicio shows the class itself.
  if (guestClassAhead(view, now)) {
    return {
      title: "Tu clase gratis está reservada",
      note: classTime,
      icon: "calendar",
      next: next == null ? "purchase" : "detail",
    };
  }
  if (next != null) {
    return {
      eyebrow: `Tu plan · ${next.planName}`,
      title: `Empieza el ${formatCivilDate(next.startsOn)}`,
      note: "Tu clase de invitada ya se usó.",
      icon: "info",
      next: "detail",
    };
  }
  return {
    title: "Clase de invitada usada",
    note: classTime,
    icon: "clock",
    next: "purchase",
  };
}
