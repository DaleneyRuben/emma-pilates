import type {
  ClientHealthPausesDto,
  HealthPauseDto,
  HealthPausePreviewDto,
} from "@pilates/api-contracts";

/** Andrea Rocha of the boards E-C17 to E-C23: 12 classes until Dec 11, today Nov 27. */
export const boardToday = "2026-11-27";

export const grantPreview: HealthPausePreviewDto = {
  action: "grant",
  startsOn: "2026-11-17",
  endsOn: "2026-12-20",
  days: 34,
  canBookFrom: "2026-12-21",
  plan: {
    subscriptionId: "subscription-1",
    planName: "Paquete de 12 clases",
    endsOn: "2026-12-11",
    endsOnAfter: "2027-01-14",
  },
  nextPlans: [],
  freezes: [],
  returnedClasses: [
    {
      bookingId: "missed-1",
      startsAt: "2026-11-18T22:00:00.000Z",
      classTypeName: "Reformer",
      branchName: "Centro",
      reason: "no_show",
    },
    {
      bookingId: "missed-2",
      startsAt: "2026-11-23T22:00:00.000Z",
      classTypeName: "Reformer",
      branchName: "Centro",
      reason: "unmarked",
    },
  ],
  cancelledBookings: [
    {
      bookingId: "booked-1",
      startsAt: "2026-11-30T22:00:00.000Z",
      classTypeName: "Reformer",
      branchName: "Centro",
      reason: "cancelled",
    },
  ],
  countedAgain: [],
  cancelledBookingsNotRestored: 0,
  waitlists: [],
  recoversFounderPlace: false,
  notifiesClient: true,
};

export const activePause: HealthPauseDto = {
  id: "pause-1",
  version: 1,
  state: "active",
  startsOn: "2026-11-17",
  endsOn: "2026-12-20",
  canBookFrom: "2026-12-21",
  planName: "Paquete de 12 clases",
  planEndsOnBefore: "2026-12-11",
  planEndsOn: "2027-01-14",
  canChangeFirstDay: true,
  note: "Operación de rodilla. Reposo de cuatro semanas.",
  changes: [
    {
      kind: "granted",
      startsOn: "2026-11-17",
      endsOn: "2026-12-20",
      planEndsOn: "2027-01-14",
      changedAt: "2026-11-27T15:00:00.000Z",
      changedByName: "Ana Méndez",
    },
  ],
};

export const noPauses: ClientHealthPausesDto = {
  pauses: [],
  blocker: null,
  observedPaymentId: null,
  lastAttendedOn: "2026-11-16",
  earliestStartsOn: null,
};
