import type { FreezeReviewDto, HealthPauseDto } from "@pilates/api-contracts";

import { approvedFreeze } from "../administrator/freeze-fixtures";
import { activePause } from "./health-pause-fixtures";

const half = {
  id: "pause-1",
  startsOn: "2026-11-25",
  endsOn: "2026-11-29",
  planName: "Paquete de 8 clases",
  planEndsOnBefore: "2026-12-04",
  planEndsOn: "2026-11-29",
};
const rest = {
  id: "pause-2",
  startsOn: "2026-11-30",
  endsOn: "2026-12-20",
  planName: "Paquete de 12 clases",
  planEndsOnBefore: "2026-12-29",
  planEndsOn: "2027-01-19",
};

export const wholePause: NonNullable<HealthPauseDto["wholePause"]> = {
  id: "whole-1",
  state: "active",
  startsOn: half.startsOn,
  endsOn: rest.endsOn,
  canBookFrom: "2026-12-21",
  halves: [half, rest],
};

const [granted] = activePause.changes;
const sale = { changedAt: "2026-11-27T19:00:00.000Z", changedByName: "Camila Rojas" };

/**
 * The boards of R20: Andrea renewed while paused, so her pause has five days on
 * the plan she had and twenty-one on the new one. The sale wrote on both rows.
 */
export const firstHalf: HealthPauseDto = {
  ...activePause,
  ...half,
  version: 2,
  canBookFrom: rest.startsOn,
  changes: [
    { ...granted!, startsOn: half.startsOn, endsOn: rest.endsOn, planEndsOn: "2026-12-30" },
    {
      ...sale,
      kind: "changed",
      startsOn: half.startsOn,
      endsOn: half.endsOn,
      planEndsOn: half.planEndsOn,
    },
  ],
  wholePause,
};
export const secondHalf: HealthPauseDto = {
  ...activePause,
  ...rest,
  state: "scheduled",
  changes: [
    {
      ...sale,
      kind: "granted",
      startsOn: rest.startsOn,
      endsOn: rest.endsOn,
      planEndsOn: rest.planEndsOn,
    },
  ],
  wholePause,
};
/** As the server lists them: newest first. */
export const splitPause = [secondHalf, firstHalf];

const review: FreezeReviewDto = {
  ...approvedFreeze,
  kind: "health",
  clientId: "client-andrea",
  clientName: "Andrea Rocha",
  reason: "Por salud",
  wholePause,
};
/** The same pause among the decided ones: the renewal's row comes first. */
export const splitReviews: FreezeReviewDto[] = [
  {
    ...review,
    id: rest.id,
    startsOn: rest.startsOn,
    endsOn: rest.endsOn,
    decidedAt: sale.changedAt,
    decidedByName: sale.changedByName,
  },
  {
    ...review,
    id: half.id,
    startsOn: half.startsOn,
    endsOn: half.endsOn,
    decidedAt: granted!.changedAt,
    decidedByName: "Ana Méndez",
  },
];
