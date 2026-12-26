import type {
  HealthPauseClassLine,
  HealthPausePreview,
} from './describe-health-pause';
import type {
  ClientHealthPausesDto,
  HealthPauseClassDto,
  HealthPausePreviewDto,
} from './health-pause.dto';
import type { HealthPauses } from './health-pauses';
import { wholePauseField } from './whole-health-pause.dto';

const civil = (date: Date): string => date.toISOString().slice(0, 10);
const civilOrNull = (date: Date | null): string | null =>
  date === null ? null : civil(date);
const classLine = (line: HealthPauseClassLine): HealthPauseClassDto => ({
  ...line,
  startsAt: line.startsAt.toISOString(),
});

const planLine = (plan: HealthPausePreview['plan']) => ({
  ...plan,
  endsOn: civil(plan.endsOn),
  endsOnAfter: civil(plan.endsOnAfter),
});

export const toHealthPausePreviewDto = (
  preview: HealthPausePreview,
): HealthPausePreviewDto => ({
  action: preview.action,
  startsOn: civil(preview.startsOn),
  endsOn: civil(preview.endsOn),
  days: preview.days,
  canBookFrom: civil(preview.canBookFrom),
  plan: planLine(preview.plan),
  otherPlans: preview.otherPlans.map(planLine),
  nextPlans: preview.nextPlans.map((plan) => ({
    ...plan,
    startsOn: civil(plan.startsOn),
    startsOnAfter: civil(plan.startsOnAfter),
  })),
  freezes: preview.freezes.map((freeze) => ({
    effect: freeze.effect,
    startsOn: civil(freeze.startsOn),
    endsOn: civil(freeze.endsOn),
    endsOnAfter: civilOrNull(freeze.endsOnAfter),
  })),
  returnedClasses: preview.returnedClasses.map(classLine),
  cancelledBookings: preview.cancelledBookings.map(classLine),
  countedAgain: preview.countedAgain.map(classLine),
  cancelledBookingsNotRestored: preview.cancelledBookingsNotRestored,
  waitlists: preview.waitlists.map((line) => ({
    ...line,
    startsAt: line.startsAt.toISOString(),
  })),
  recoversFounderPlace: preview.recoversFounderPlace,
  notifiesClient: preview.notifiesClient,
});

export const toClientHealthPausesDto = (
  read: Awaited<ReturnType<HealthPauses['list']>>,
): ClientHealthPausesDto => ({
  blocker: read.blocker,
  observedPaymentId: read.observedPaymentId,
  lastAttendedOn: civilOrNull(read.lastAttendedOn),
  earliestStartsOn: civilOrNull(read.earliestStartsOn),
  pauses: read.pauses.map(({ wholePause, ...pause }) => ({
    ...pause,
    ...wholePauseField(wholePause),
    startsOn: civil(pause.startsOn),
    endsOn: civil(pause.endsOn),
    canBookFrom: civil(pause.canBookFrom),
    planEndsOnBefore: civil(pause.planEndsOnBefore),
    planEndsOn: civil(pause.planEndsOn),
    changes: pause.changes.map((change) => ({
      ...change,
      startsOn: civilOrNull(change.startsOn),
      endsOn: civilOrNull(change.endsOn),
      planEndsOn: civil(change.planEndsOn),
      changedAt: change.changedAt.toISOString(),
    })),
  })),
});
