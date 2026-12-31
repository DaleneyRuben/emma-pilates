import { act, cleanup, fireEvent, render, screen } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { assistant } from "../assistant/assistant-fixtures";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import { classRosterRoutes } from "./class-roster-fixtures";

jest.setTimeout(20_000);

const arrival = "/api/v1/assistant/bookings/booking-paola/arrival";
const settle = (time: number) => act(async () => new Promise((done) => setTimeout(done, time)));
const llego = () => screen.getByRole("button", { name: "Paola Méndez: Llegó" });

// ADR-0035: the screen never says something the server does not have.
describe("«Llegó» tapped again while it is being saved", () => {
  let saved: boolean;

  beforeEach(async () => {
    saved = false;
    // The server applies each request as it comes and answers 200 ms later.
    const later = (body: () => Response) =>
      new Promise<Response>((done) => setTimeout(() => done(body()), 200));
    const routes = {
      ...classRosterRoutes(assistant),
      [`PUT ${arrival}`]: () => {
        saved = true;
        return later(() => jsonResponse({ arrivedAt: new Date().toISOString() }));
      },
      [`DELETE ${arrival}`]: () => {
        saved = false;
        return later(() => new Response(null, { status: 204 }));
      },
    };
    await render(<App runtime={createStaffRuntime(routeFetcher(routes), "assistant")} />);
    await fireEvent.press(await screen.findByTestId("tab-schedule", {}, { timeout: 10_000 }));
    await fireEvent.press(await screen.findByTestId("schedule-session-session-1"));
    await screen.findByText("Paola Méndez");
  });

  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("keeps the arrival of a double tap, on the screen and on the server", async () => {
    await fireEvent.press(llego());
    await fireEvent.press(llego());
    await settle(600);

    expect(saved).toBe(true);
    expect(llego()).toBeSelected();
  });

  it("takes the arrival back with a tap made once it was saved", async () => {
    await fireEvent.press(llego());
    await settle(400);
    await fireEvent.press(llego());
    await settle(400);

    expect(saved).toBe(false);
    expect(llego()).not.toBeSelected();
  });
});
