import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { boliviaCivilDate, civilDateRange, clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";
import {
  branch,
  classType,
  detail,
  listed,
  profile,
  subscription,
} from "./session-detail-test-support";

jest.setTimeout(20_000);

// On the iPad the panel never got the focus event back from Elige tu plan
// (tester, PR 455); here no screen gets one, so only her plan's new read can
// clear the refusal.
jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual<object>("@react-navigation/native"),
  useFocusEffect: () => undefined,
}));

const hidden = { includeHiddenElements: true };
const { from, until } = civilDateRange(boliviaCivilDate(new Date()));
const listUrl = `/api/v1/sessions?branchId=branch-centro&from=${encodeURIComponent(from)}&until=${encodeURIComponent(until)}&limit=100`;

// Tester, iPad Pro 11 (PR 455): beside Reservar's list the class detail is a
// panel, not a screen of its own, so a refusal must not wait for a focus the
// panel never gets. Once her plan is read again (Elige tu plan reads it), the
// refusal is gone and the class books.
describe("A refused booking in Reservar's tablet panel", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("forgets the refusal once her plan is read again", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ fontScale: 1, height: 1194, scale: 2, width: 834 });
    let remaining = 0;
    const fetcher = routeFetcher({
      "/api/v1/clients/current": () => jsonResponse(profile),
      "/api/v1/clients/current/subscription": () => jsonResponse(subscription(remaining)),
      "/api/v1/branches": () => jsonResponse([branch]),
      "/api/v1/class-types": () => jsonResponse([classType]),
      [listUrl]: () => jsonResponse([listed(3)]),
      "/api/v1/sessions/session-1": () => jsonResponse(detail(3)),
      "POST /api/v1/sessions/session-1/bookings": () =>
        jsonResponse({ code: "no_eligible_subscription", status: 409, title: "Conflict" }, 409),
    });
    // She opens the class while the plan still shows a class left.
    remaining = 1;
    const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
    await waitFor(() => expect(screen.getByTestId("tab-booking", hidden)).toBeOnTheScreen(), {
      timeout: 10_000,
    });
    await fireEvent.press(screen.getByTestId("tab-booking", hidden));
    await fireEvent.press(await screen.findByRole("button", { name: /^Reformer Pilates \d/ }));
    await fireEvent.press(await screen.findByRole("button", { name: "Reservar esta clase" }));
    expect(await screen.findByText("No te quedan clases en tu plan.")).toBeOnTheScreen();

    // The studio gives two classes back; she looks at the plans and returns.
    remaining = 2;
    await fireEvent.press(screen.getByRole("button", { name: "Comprar un plan" }));
    await waitFor(() => expect(screen.getByText("Elige tu plan")).toBeOnTheScreen());
    await fireEvent.press(
      within(screen.getAllByTestId("screen-top-bar").at(-1)!).getAllByRole("button")[0],
    );

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Reservar esta clase" })).toBeEnabled(),
    );
    expect(screen.queryByTestId("session-blocked-reason")).toBeNull();
  });
});
