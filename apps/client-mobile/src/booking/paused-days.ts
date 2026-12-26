import type { ClientSubscriptionDto } from "@pilates/api-contracts";
import { addCivilDays } from "@pilates/mobile-core";

import { approvedFreeze, type ApprovedFreeze, isFrozen } from "./frozen-day";

/**
 * Every span of days the server refuses to book, the nearest first (ADR-0017):
 * her approved `freeze` and her `otherPauses`, each read on its own. Pauses with
 * no free day between them are one span, so its end is the day before she is back.
 */
export function pausedDays(
  view: Pick<ClientSubscriptionDto, "freeze" | "otherPauses" | "subscription"> | null | undefined,
  today: string,
): ApprovedFreeze[] {
  const freeze = approvedFreeze(view ?? undefined, today);
  const planEnd = view?.subscription?.endsOn ?? null;
  const others = (view?.otherPauses ?? []).filter(({ endsOn }) => endsOn >= today);
  const pauses = [...(freeze === null ? [] : [freeze]), ...others]
    // One in the next Plan says nothing of when this one ends.
    .map(({ endsOn, startsOn }) => ({
      endsOn,
      planEndsOn: planEnd !== null && startsOn <= planEnd ? planEnd : null,
      startsOn,
    }))
    .sort((a, b) => a.startsOn.localeCompare(b.startsOn));
  const spans: ApprovedFreeze[] = [];
  for (const pause of pauses) {
    const last = spans.at(-1);
    if (last !== undefined && pause.startsOn <= addCivilDays(last.endsOn, 1)) {
      if (pause.endsOn > last.endsOn) spans[spans.length - 1] = { ...last, endsOn: pause.endsOn };
    } else spans.push(pause);
  }
  return spans;
}

/** The span that holds a day, or null when she can book on it. */
export function pauseOn(day: string, pauses: readonly ApprovedFreeze[]): ApprovedFreeze | null {
  return pauses.find((pause) => isFrozen(day, pause)) ?? null;
}
