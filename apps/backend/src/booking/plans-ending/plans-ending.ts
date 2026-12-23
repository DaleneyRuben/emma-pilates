import { addCivilDays } from '../../time/bolivia-time';
import type { ClientPhotoRef } from '../client/client-photo-of';
import {
  founderRenewalDeadline,
  type FounderRules,
} from '../payments/founder-membership';

export const planEndingGroups = [
  'within_7_days',
  'within_15_days',
  'within_30_days',
] as const;
export type PlanEndingGroup = (typeof planEndingGroups)[number];

/** With this many classes or fewer she needs a Plan soon, whenever it ends. */
const fewClasses = 2;

type EndingPlan = {
  clientId: string;
  name: string;
  photo: ClientPhotoRef;
  phone: string | null;
  planEndsOn: Date;
  classesLeft: number;
};

/** The latest real Plan of a Client that has not ended. */
export type RunningPlan = EndingPlan & {
  startsOn: Date;
  /** Paid, or its transfer is in review. */
  hasNextPlan: boolean;
  paused: boolean;
  /** How long a founder may be without a Plan; null for who is not one. */
  founderRules: Pick<FounderRules, 'founderGapDays' | 'closedDays'> | null;
};

export type PlanEnding = EndingPlan & {
  group: PlanEndingGroup;
  /** The last day the next Plan may start and keep the founder discount. */
  discountUntil: Date | null;
};

const groupOf = (plan: RunningPlan, today: Date): PlanEndingGroup | null => {
  const endsWithin = (days: number) =>
    plan.planEndsOn <= addCivilDays(today, days);
  if (plan.classesLeft <= fewClasses || endsWithin(7)) return 'within_7_days';
  if (endsWithin(15)) return 'within_15_days';
  return endsWithin(30) ? 'within_30_days' : null;
};

/** «Por vencer»: who will need a Plan and has not paid it, the soonest first. */
export const plansEnding = (
  plans: readonly RunningPlan[],
  today: Date,
): PlanEnding[] =>
  plans
    .flatMap((plan): PlanEnding[] => {
      const group = groupOf(plan, today);
      if (
        group === null ||
        plan.hasNextPlan ||
        plan.paused ||
        plan.startsOn > today ||
        plan.planEndsOn < today
      ) {
        return [];
      }
      const { clientId, name, photo, phone, planEndsOn, classesLeft } = plan;
      return [
        {
          clientId,
          name,
          photo,
          phone,
          planEndsOn,
          classesLeft,
          group,
          discountUntil:
            plan.founderRules === null
              ? null
              : founderRenewalDeadline(planEndsOn, plan.founderRules),
        },
      ];
    })
    .sort(
      (left, right) =>
        planEndingGroups.indexOf(left.group) -
          planEndingGroups.indexOf(right.group) ||
        left.planEndsOn.getTime() - right.planEndsOn.getTime() ||
        left.name.localeCompare(right.name, 'es'),
    );
