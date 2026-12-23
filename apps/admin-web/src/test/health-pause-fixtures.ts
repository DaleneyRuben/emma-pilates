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
