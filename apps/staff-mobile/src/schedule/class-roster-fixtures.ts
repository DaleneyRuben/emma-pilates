import {
  assistant,
  assistantRoutes,
  from,
  session,
  sessionDetail,
  until,
} from "../assistant/assistant-fixtures";
import { jsonResponse } from "../test-support";
import { rosterBooking, sessionRoster } from "../test-support/usability-fixtures";

/** E-H12/H13: the class «Clase» opens from Horario; its fixtures and routes. */
export const coordinator = {
  ...assistant,
  id: "staff-9",
  name: "Carolina Rivas",
  role: "coordinator",
};
export const administrator = {
  ...assistant,
  id: "staff-1",
  name: "Paola Arce",
  role: "administrator",
};

export const daySessions = `/api/v1/sessions?branchId=branch-centro&from=${encodeURIComponent(from)}&until=${encodeURIComponent(until)}&limit=100&includeCancelled=true`;
export const rosterPath = "/api/v1/administrator/sessions/session-1/roster";

export const mariana = rosterBooking({
  bookingId: "booking-mariana",
  clientId: "client-mariana",
  clientName: "Mariana Peña",
  classNumber: 9,
});
export const paola = rosterBooking({
  bookingId: "booking-paola",
  clientId: "client-paola",
  clientName: "Paola Méndez",
  classNumber: 1,
});
export const sofia = rosterBooking({
  bookingId: "booking-sofia",
  clientId: "client-sofia",
  clientName: "Sofía Guzmán",
  classNumber: 7,
  arrivedAt: "2026-12-10T14:55:00.000Z",
});
export const fabiola = {
  waitlistEntryId: "waitlist-fabiola",
  clientId: "client-fabiola",
  clientName: "Fabiola Torrez",
  clientPhoto: null,
  position: 1,
};

export const roster = sessionRoster([mariana, paola, sofia]);
export const fullDetail = {
  ...sessionDetail,
  bookedCount: 12,
  availableSeats: 0,
  waitlistCount: 1,
};

type Route = (init?: RequestInit) => Response;

export function classRosterRoutes(
  profile: unknown,
  extra: Record<string, Route> = {},
): Record<string, Route> {
  return {
    ...assistantRoutes(),
    "/api/v1/staff-members/current": () => jsonResponse(profile),
    "/api/v1/administrator/contact-alerts": () => jsonResponse({ items: [], totalItems: 0 }),
    [daySessions]: () => jsonResponse([session]),
    "/api/v1/sessions/session-1": () => jsonResponse(sessionDetail),
    [rosterPath]: () => jsonResponse(roster),
    ...extra,
  };
}
