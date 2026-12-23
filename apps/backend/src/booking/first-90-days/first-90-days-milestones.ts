/** The messages that go out by days since her first real Plan started. */
export const countedMilestones = ['week_1', 'day_30', 'day_90'] as const;

type CountedMilestone = (typeof countedMilestones)[number];

// day_2 keeps the name it is stored and sent under, which the installed apps
// know. Since 2026-12-23 it follows her first class, not the calendar
// (first-class-question.ts).
export type LifecycleMilestone = 'day_2' | CountedMilestone;

const dayMilliseconds = 24 * 60 * 60 * 1_000;

export const milestoneOffsets = {
  week_1: 7,
  day_30: 30,
  day_90: 90,
} as const;

export const elapsedCivilDays = (startsOn: Date, today: Date): number =>
  Math.floor((today.getTime() - startsOn.getTime()) / dayMilliseconds);

export const isMilestoneDue = (
  milestone: CountedMilestone,
  startsOn: Date,
  today: Date,
): boolean => elapsedCivilDays(startsOn, today) >= milestoneOffsets[milestone];

export const dueMilestones = (
  startsOn: Date,
  today: Date,
  alreadySent: ReadonlySet<LifecycleMilestone>,
): CountedMilestone[] => {
  return countedMilestones.filter(
    (milestone) =>
      isMilestoneDue(milestone, startsOn, today) && !alreadySent.has(milestone),
  );
};
