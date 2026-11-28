import { cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { assistantRoutes, expiredOverview, openLucia, overview } from "./assistant-fixtures";

jest.setTimeout(20_000);

// Owner, real iPad on TestFlight 1.3.0: a payment approved from another
// phone never reached the open client overview, and nothing refreshed it.
describe("the Staff client overview refresh", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("reads the Client again when pulled down", async () => {
    let approved = false;
    let reads = 0;
    const screen = await openLucia({
      ...assistantRoutes(),
      "/api/v1/assistant/clients/client-lucia": () => {
        reads += 1;
        return jsonResponse(approved ? overview : expiredOverview);
      },
    });
    await waitFor(() => expect(screen.getByText("Plan vencido")).toBeOnTheScreen());
    const before = reads;

    approved = true;
    // React Native's Jest mock keeps no props on the refresh control host, so
    // it is the scroll view's first child; the event still reaches onRefresh.
    const [refreshControl] = screen.getByTestId("client-overview-scroll").children;
    await fireEvent(refreshControl as Parameters<typeof fireEvent>[0], "refresh");

    await waitFor(() => expect(screen.queryByText("Plan vencido")).toBeNull());
    expect(reads).toBeGreaterThan(before);
  });
});
