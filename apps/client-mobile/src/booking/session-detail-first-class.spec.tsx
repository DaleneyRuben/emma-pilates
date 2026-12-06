import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { detail, endsAt, openDetail, startsAt } from "./session-detail-test-support";

jest.setTimeout(20_000);

const thisClass = {
  relation: "this_class",
  bookingId: "booking-1",
  classTypeName: "Reformer Pilates",
  startsAt: startsAt.toISOString(),
  endsAt: endsAt.toISOString(),
};
const home = (firstBookingId: string | null) =>
  jsonResponse({
    welcomeSeen: true,
    attendedThisWeek: 0,
    hasBooked: true,
    firstClass:
      firstBookingId === null ? null : { bookingId: firstBookingId, startsAt: thisClass.startsAt },
  });
const hidden = { includeHiddenElements: true };

// M14 (C04z3): the detail of her first booked class adds «Tu primera clase»,
// decided by the home summary's first class.
describe("Client Session detail of her first booking", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("adds «Tu primera clase» with the socks and the arrival time", async () => {
    const { screen } = await openDetail({
      "/api/v1/sessions/session-1": () => jsonResponse({ ...detail(3), yourBooking: thisClass }),
      "GET /api/v1/clients/current/home": () => home("booking-1"),
    });

    const card = within(await screen.findByTestId("session-first-class"));
    expect(card.getByText("Tu primera clase")).toBeOnTheScreen();
    expect(card.getByText("Trae medias antideslizantes: son obligatorias.")).toBeOnTheScreen();
    expect(card.getByText("Llega 5 a 10 min antes. Hay 10 min de tolerancia.")).toBeOnTheScreen();
    expect(card.getByTestId("glyph-sock", hidden)).toBeOnTheScreen();
    expect(card.getByTestId("glyph-walk", hidden)).toBeOnTheScreen();
    // C04z3: a white card outlined in 400, between the facts and «Sobre la clase».
    expect(screen.getByTestId("session-first-class")).toHaveStyle({
      backgroundColor: "#FFFBFB",
      borderColor: "#CDA697",
      borderWidth: 1.5,
    });
    const order = screen
      .getAllByTestId(/^session-(facts|first-class|about)$/)
      .map((node) => node.props.testID);
    expect(order).toEqual(["session-facts", "session-first-class", "session-about"]);
  });

  it("opens «Cómo funciona el estudio» from the card", async () => {
    const { screen } = await openDetail({
      "/api/v1/sessions/session-1": () => jsonResponse({ ...detail(3), yourBooking: thisClass }),
      "GET /api/v1/clients/current/home": () => home("booking-1"),
    });

    await fireEvent.press(await screen.findByRole("link", { name: "Cómo funciona el estudio" }));

    expect(
      await screen.findByRole("header", { name: "Cómo funciona el estudio" }),
    ).toBeOnTheScreen();
  });

  it("leaves the card out for a later booking", async () => {
    const { screen } = await openDetail({
      "/api/v1/sessions/session-1": () => jsonResponse({ ...detail(3), yourBooking: thisClass }),
      "GET /api/v1/clients/current/home": () => home("booking-0"),
    });

    await waitFor(() => expect(screen.getByText("Ya reservaste esta clase")).toBeOnTheScreen());
    expect(screen.queryByText("Tu primera clase")).toBeNull();
  });

  it("leaves the card out for a class she has not booked", async () => {
    const { screen } = await openDetail({
      "GET /api/v1/clients/current/home": () => home("booking-1"),
    });

    expect(screen.getByRole("button", { name: "Reservar esta clase" })).toBeOnTheScreen();
    expect(screen.queryByText("Tu primera clase")).toBeNull();
  });
});
