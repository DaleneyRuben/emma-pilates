import type {
  ClientHealthPausesDto,
  HealthPauseDto,
  HealthPausePreviewDto,
} from "@pilates/api-contracts";
import { addDays, boliviaToday } from "../lib/bolivia-time";

export const noHealthPauses: ClientHealthPausesDto = {
  pauses: [],
  blocker: null,
  observedPaymentId: null,
  lastAttendedOn: null,
  earliestStartsOn: null,
};

/** 347's example: 8 classes until Dec 4, paused from Nov 25 to Dec 20. */
export const grantPreview: HealthPausePreviewDto = {
  action: "grant",
  startsOn: "2026-11-25",
  endsOn: "2026-12-20",
  days: 26,
  canBookFrom: "2026-12-21",
  plan: {
    subscriptionId: "5b000000-0000-5000-8000-000000000001",
    planName: "Paquete de 8 clases",
    endsOn: "2026-12-04",
    endsOnAfter: "2026-12-30",
  },
  nextPlans: [],
  freezes: [],
  returnedClasses: [],
  cancelledBookings: [],
  countedAgain: [],
  cancelledBookingsNotRestored: 0,
  waitlists: [],
  recoversFounderPlace: false,
  notifiesClient: true,
};

/** A pause that started `daysAgo` days ago (negative: still to start). */
export const healthPause = (
  daysAgo: number,
  extra: Partial<HealthPauseDto> = {},
): HealthPauseDto => {
  const today = boliviaToday();
  const startsOn = addDays(today, -daysAgo);
  const endsOn = addDays(startsOn, 25);
  return {
    id: "6d000000-0000-5000-8000-000000000001",
    version: 2,
    state: daysAgo >= 0 ? "active" : "scheduled",
    startsOn,
    endsOn,
    canBookFrom: addDays(endsOn, 1),
    planName: "Paquete de 8 clases",
    planEndsOnBefore: "2026-12-04",
    planEndsOn: "2026-12-30",
    canChangeFirstDay: true,
    note: "Operación de rodilla. Reposo de cuatro semanas.",
    changes: [
      {
        kind: "granted",
        startsOn,
        endsOn,
        planEndsOn: "2026-12-30",
        changedAt: "2026-11-27T15:00:00.000Z",
        changedByName: "Ana Méndez",
      },
    ],
    ...extra,
  };
};

/**
 * Five days on the Plan she had and twenty-one on the one she renewed with,
 * both written by the sale at the same instant.
 */
export const splitPause = (
  daysAgo: number,
): [first: HealthPauseDto, rest: HealthPauseDto] => {
  const today = boliviaToday();
  const whole = healthPause(daysAgo);
  const eve = addDays(whole.startsOn, 4);
  const from = addDays(eve, 1);
  const sale = {
    changedAt: "2026-11-27T19:00:00.000Z",
    changedByName: "Camila Rojas",
  };
  const stateOf = (startsOn: string, endsOn: string) =>
    endsOn < today ? "ended" : startsOn > today ? "scheduled" : "active";
  const first: HealthPauseDto = {
    ...whole,
    state: stateOf(whole.startsOn, eve),
    endsOn: eve,
    canBookFrom: from,
    planEndsOn: eve,
    changes: [
      ...whole.changes,
      {
        ...sale,
        kind: "changed",
        startsOn: whole.startsOn,
        endsOn: eve,
        planEndsOn: eve,
      },
    ],
  };
  const rest: HealthPauseDto = {
    ...whole,
    id: "6d000000-0000-5000-8000-000000000002",
    version: 1,
    state: stateOf(from, whole.endsOn),
    startsOn: from,
    planName: "Paquete de 12 clases",
    planEndsOnBefore: "2026-12-29",
    planEndsOn: "2027-01-19",
    changes: [
      {
        ...sale,
        kind: "granted",
        startsOn: from,
        endsOn: whole.endsOn,
        planEndsOn: "2027-01-19",
      },
    ],
  };
  const half = ({
    id,
    startsOn,
    endsOn,
    planName,
    planEndsOnBefore,
    planEndsOn,
  }: HealthPauseDto) => ({
    id,
    startsOn,
    endsOn,
    planName,
    planEndsOnBefore,
    planEndsOn,
  });
  const wholePause = {
    id: first.id,
    state: whole.endsOn < today ? ("ended" as const) : whole.state,
    startsOn: whole.startsOn,
    endsOn: whole.endsOn,
    canBookFrom: whole.canBookFrom,
    halves: [half(first), half(rest)],
  };
  return [
    { ...first, wholePause },
    { ...rest, wholePause },
  ];
};
