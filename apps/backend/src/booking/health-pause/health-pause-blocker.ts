import { addCivilDays, boliviaDate } from '../../time/bolivia-time';
import {
  planHealthPause,
  type HealthPauseFacts,
  type HealthPauseRefusalCode,
} from './plan-health-pause';

/** What no choice of dates can solve. */
export type HealthPauseBlocker = Extract<
  HealthPauseRefusalCode,
  | 'health_pause_no_plan'
  | 'health_pause_payment_observed'
  | 'health_pause_no_classes_left'
>;

const isBlocker = (code: HealthPauseRefusalCode): code is HealthPauseBlocker =>
  code === 'health_pause_no_plan' ||
  code === 'health_pause_payment_observed' ||
  code === 'health_pause_no_classes_left';

/** The last day she came to a class, of those the facts hold. */
export const lastAttendedOn = (facts: HealthPauseFacts): Date | null =>
  facts.classes.reduce<Date | null>((last, booking) => {
    if (booking.attendance !== 'attended') return last;
    const day = boliviaDate(booking.startsAt);
    return last === null || day > last ? day : last;
  }, null);

/**
 * Why no pause can be granted at all, before anybody chooses a date. Each
 * plan is tried from its first day after the last class she came to, which
 * is when most classes come back.
 */
export const healthPauseBlocker = (
  facts: HealthPauseFacts,
): HealthPauseBlocker | null => {
  const attended = lastAttendedOn(facts);
  const today = boliviaDate(facts.now);
  let blocker: HealthPauseBlocker = 'health_pause_no_plan';
  const newestFirst = [...facts.plans].sort(
    (one, other) => other.startsOn.getTime() - one.startsOn.getTime(),
  );
  for (const plan of newestFirst) {
    const free = attended === null ? plan.startsOn : addCivilDays(attended, 1);
    const startsOn = free > plan.startsOn ? free : plan.startsOn;
    if (plan.kind !== 'paid' || startsOn > plan.endsOn) continue;
    // Another pause only takes some dates.
    const outcome = planHealthPause(
      { ...facts, otherPauses: [] },
      { startsOn, endsOn: startsOn > today ? startsOn : today },
    );
    if (outcome.allowed || !isBlocker(outcome.code)) return null;
    if (blocker === 'health_pause_no_plan') blocker = outcome.code;
  }
  return blocker;
};
