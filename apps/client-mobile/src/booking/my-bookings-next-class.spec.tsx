import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache, illustrations } from "@pilates/mobile-core";

import App from "../../App";
import {
  ancestorBackgrounds,
  createClientRuntime,
  jsonResponse,
  routeFetcher,
} from "../test-support";

jest.setTimeout(20_000);

const profile = {
  id: "client-1",
  name: "Lucía Fernández",
  email: "lucia@example.com",
  phone: null,
  referralCode: "REF-LUCIA",
};
const active = {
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
const hour = 60 * 60 * 1_000;
const facts = (offset: number) => {
  const startsAt = new Date(Date.now() + offset);
  return {
    startsAt: startsAt.toISOString(),
    endsAt: new Date(startsAt.getTime() + 50 * 60 * 1_000).toISOString(),
  };
};
const waitlisted = {
  kind: "waitlist",
  waitlistEntryId: "entry-1",
  sessionId: "session-wait",
  classTypeName: "Pilates Prenatal",
  trainerName: "Andrea Suárez",
  branchName: "Equipetrol",
  ...facts(20 * hour),
};
const soon = {
  kind: "booking",
  bookingId: "booking-soon",
  sessionId: "session-soon",
  classTypeName: "Mat Pilates",
  trainerName: "Daniela Ortiz",
  branchName: "Urubó",
  ...facts(30 * hour),
};
const later = {
  kind: "booking",
  bookingId: "booking-later",
  sessionId: "session-later",
  classTypeName: "Reformer Pilates",
  trainerName: "Emma Vargas",
  branchName: "Centro",
  ...facts(50 * hour),
};

async function openMyBookings(
  upcoming: unknown[],
  extraRoutes: Parameters<typeof routeFetcher>[0] = {},
) {
  const fetcher = routeFetcher({
    ...extraRoutes,
    "/api/v1/clients/current": () => jsonResponse(profile),
    "/api/v1/clients/current/subscription": () => jsonResponse(active),
    "/api/v1/bookings": () => jsonResponse(upcoming),
  });
  const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
  await waitFor(
    () => expect(screen.getByRole("tab", { name: /^Mis reservas$/ })).toBeOnTheScreen(),
    { timeout: 10_000 },
  );
  await fireEvent.press(screen.getByRole("tab", { name: /^Mis reservas$/ }));
  await waitFor(() => expect(screen.getByTestId("bookings-next-class")).toBeOnTheScreen());
  return screen;
}

// FIX-089 (ClaseE, Rosa Emma C05): the first booked class tops Mis reservas as
// the 600 hero, its action at the hero's foot; the others stay white cards. A waitlist
// place is a normal state, said in words rather than a pill.
describe("Client Mis reservas, palette B", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("puts the next booked class on top as the hero, with its action inside it", async () => {
    const screen = await openMyBookings([waitlisted, soon, later]);

    const hero = screen.getByTestId("bookings-next-class");
    expect(hero).toHaveStyle({ backgroundColor: "#DABDB8" });
    // Redesign C05 (rule 21): the hour first, large, then the class.
    expect(within(hero).getByText(/^\d\d:\d\d$/)).toHaveStyle({ color: "#6A4643", fontSize: 38 });
    expect(within(hero).getByText("Mat Pilates")).toHaveStyle({ color: "#6A4643" });
    expect(within(hero).getByText("Urubó · Daniela Ortiz")).toBeOnTheScreen();
    // E23 (owner decision 6, C05; M12): until when the class returns to the plan.
    // Tester NEW-D: beside its clock the line wraps inside the card, never past its edge.
    expect(within(hero).getByText(/^Cancela y vuelve a tu plan hasta /)).toHaveStyle({
      flexShrink: 1,
    });
    expect(within(hero).queryByText(/gratis/)).toBeNull();
    // Owner decision 344n: the day is a plain cacao label, with no box.
    const day = within(hero).getByText(/^Próxima · /);
    expect(day).toHaveStyle({ color: "#6A4643", textTransform: "uppercase" });
    expect(ancestorBackgrounds(day)[0]).toBe("#DABDB8");
    // A screen reader hears the eyebrow in sentence case, not spelled out.
    expect(within(hero).getByLabelText(/^Próxima · /)).toBeOnTheScreen();
    // Decision 6: only the next booking carries its link; the rest open their detail.
    expect(screen.getAllByRole("button", { name: "Cancelar reserva" })).toHaveLength(1);
    expect(within(hero).getByRole("button", { name: "Cancelar reserva" })).toBeOnTheScreen();
    // The hero's class is not repeated as a card below it.
    expect(screen.getAllByText("Mat Pilates")).toHaveLength(1);
    expect(screen.getByText("Reformer Pilates")).toBeOnTheScreen();
    // Decision 6 (C05): «Después» over the rest, «Reservar otra clase» at the end.
    expect(screen.getByRole("header", { name: "Después" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Reservar otra clase" })).toBeOnTheScreen();
  });

  // Audit CD-16 (C05, C05i, 05T): every Mis reservas main card shows side_w,
  // whatever the class.
  it("draws the side stretch on the main card whatever the class", async () => {
    const screen = await openMyBookings([soon]);

    const figure = screen.getByTestId("bookings-next-class-figure", {
      includeHiddenElements: true,
    });
    // 344n: the drawing is cacao on the rose card.
    expect(figure).toHaveStyle({ height: 88, right: -1, top: 15, width: 127 });
    const image = screen.getByTestId("bookings-next-class-figure-image", {
      includeHiddenElements: true,
    });
    expect(image).toHaveProp("source", illustrations.sideWhite);
    expect(image).toHaveStyle({ tintColor: "#6A4643" });
    expect(screen.getByTestId("bookings-next-class")).toHaveStyle({ paddingBottom: 8 }); // 344n: 8 under a card that ends in a link.
  });

  // Audit CD-15 (C05k): without an action link the card closes with 16 pt.
  it("pads the card's foot by 16 when it has no action", async () => {
    const screen = await openMyBookings([soon], {
      "/api/v1/studio-rules": () => jsonResponse({ code: "not_found", status: 404 }, 404),
    });

    expect(screen.queryByRole("button", { name: "Cancelar reserva" })).toBeNull();
    expect(screen.getByTestId("bookings-next-class")).toHaveStyle({ paddingBottom: 16 });
  });

  it("says a waitlist place in words, without a pill", async () => {
    const screen = await openMyBookings([waitlisted, soon]);

    const words = screen.getByText("En lista de espera");
    expect(words).toHaveStyle({ color: "#4A4A4A", fontFamily: "FiraSans_600SemiBold" });
    expect(ancestorBackgrounds(words)).not.toContain("#E7CCBF");
  });

  // C05m / C05m2 (owner decision 344n): the last place or a full class is a
  // second plain label at the right of the top row, like the day's.
  it("draws «1 lugar» as a plain label at the hero's top right", async () => {
    const screen = await openMyBookings([{ ...soon, capacity: 8, bookedCount: 7 }]);

    const places = within(screen.getByTestId("bookings-next-class")).getByText("1 lugar");
    expect(places).toHaveStyle({ color: "#6A4643" });
    expect(ancestorBackgrounds(places)[0]).toBe("#DABDB8");
    // C05m: the drawing starts lower, so it never crosses the label.
    expect(
      screen.getByTestId("bookings-next-class-figure", { includeHiddenElements: true }),
    ).toHaveStyle({ top: 47 });
  });
});
