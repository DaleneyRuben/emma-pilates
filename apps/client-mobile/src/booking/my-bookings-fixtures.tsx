import { fireEvent, render, waitFor } from "@testing-library/react-native";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";

// Shared by the Mis reservas specs: Lucía's account, her plan and her bookings.
export const profile = {
  id: "client-1",
  name: "Lucía Fernández",
  email: "lucia@example.com",
  phone: null,
  referralCode: "REF-LUCIA",
};

export const active = {
  status: "active",
  subscription: {
    id: "subscription-1",
    planName: "Paquete de 8 clases",
    originalClassAllowance: 8,
    remainingClassAllowance: 5,
    startsOn: "2026-09-11",
    endsOn: "2026-10-11",
  },
};

export const hour = 60 * 60 * 1_000;
export const at = (offsetMs: number) => new Date(Date.now() + offsetMs);
export const facts = (startsAt: Date) => ({
  startsAt: startsAt.toISOString(),
  endsAt: new Date(startsAt.getTime() + 50 * 60 * 1_000).toISOString(),
});

export const cancellable = {
  kind: "booking",
  bookingId: "booking-far",
  sessionId: "session-far",
  classTypeName: "Reformer Pilates",
  trainerName: "Emma Vargas",
  branchName: "Centro",
  ...facts(at(26 * hour)),
};
export const insideWindow = {
  kind: "booking",
  bookingId: "booking-soon",
  sessionId: "session-soon",
  classTypeName: "Mat Pilates",
  trainerName: "Daniela Ortiz",
  branchName: "Urubó",
  ...facts(at(1 * hour)),
};
export const waitlisted = {
  kind: "waitlist",
  waitlistEntryId: "entry-1",
  sessionId: "session-wait",
  classTypeName: "Pilates Prenatal",
  trainerName: "Andrea Suárez",
  branchName: "Equipetrol",
  ...facts(at(30 * hour)),
};

export function baseRoutes(upcoming: () => unknown[]) {
  return {
    "/api/v1/clients/current": () => jsonResponse(profile),
    "/api/v1/clients/current/subscription": () => jsonResponse(active),
    "/api/v1/bookings": () => jsonResponse(upcoming()),
  };
}

export async function openMyBookings(routes: Parameters<typeof routeFetcher>[0]) {
  const screen = await render(<App runtime={createClientRuntime(routeFetcher(routes))} />);

  await waitFor(
    () => {
      expect(screen.getByRole("tab", { name: /^Mis reservas$/ })).toBeOnTheScreen();
    },
    { timeout: 10_000 },
  );
  await fireEvent.press(screen.getByRole("tab", { name: /^Mis reservas$/ }));
  await waitFor(
    () => {
      expect(screen.getByRole("header", { name: "Mis reservas" })).toBeOnTheScreen();
    },
    { timeout: 5_000 },
  );

  return screen;
}
