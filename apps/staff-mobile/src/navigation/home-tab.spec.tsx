import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache, colors } from "@pilates/mobile-core";

import App from "../../App";
import { contactAlert, staffMember } from "../test-support/usability-fixtures";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

const coordinatorFetcher = (alerts = 6) =>
  routeFetcher({
    "/api/v1/staff-members/current": () =>
      jsonResponse(staffMember("coordinator", "Carolina Rivas")),
    "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
    "/api/v1/administrator/contact-alerts": () =>
      jsonResponse({
        items: Array.from({ length: alerts }, (_, index) =>
          contactAlert({ clientId: `client-${index}`, name: `Clienta ${index}` }),
        ),
        totalItems: alerts,
      }),
  });

// Redesign round 2 (E-K06, E-D01): the first tab is «Inicio», drawn as the house.
describe("the Inicio tab", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("opens the Coordinator on Inicio, its tab carrying who waits for a contact", async () => {
    const screen = await render(
      <App runtime={createStaffRuntime(coordinatorFetcher(), "coordinator")} />,
    );

    await waitFor(() => expect(screen.getByRole("header", { name: "Inicio" })).toBeOnTheScreen());
    expect(screen.queryByTestId("tab-contacts")).toBeNull();
    const tab = screen.getByTestId("tab-home");
    await waitFor(() =>
      expect(
        within(tab).getByTestId("contact-list-count", { includeHiddenElements: true }),
      ).toBeTruthy(),
    );
    expect(within(tab).getByText("6", { includeHiddenElements: true })).toBeTruthy();
    // Round 1.7.0: «9+» broke in two lines, held to the 22 pt of the icon.
    expect(
      within(tab).getByTestId("contact-list-count", { includeHiddenElements: true }).parent,
    ).toHaveStyle({ alignItems: "flex-start", width: 48 });
    // Device round 5-17: E-K06 keeps the count in white on pink on the open tab.
    expect(tab).toBeSelected();
    expect(
      within(tab).getByTestId("contact-list-count", { includeHiddenElements: true }),
    ).toHaveStyle({ backgroundColor: colors.primary });
  });

  it("pushes Para contactar over the Coordinator's Inicio", async () => {
    const screen = await render(
      <App runtime={createStaffRuntime(coordinatorFetcher(2), "coordinator")} />,
    );

    await fireEvent.press(await screen.findByRole("button", { name: "Ver todas" }));

    await waitFor(() =>
      expect(screen.getByRole("header", { name: "Para contactar" })).toBeOnTheScreen(),
    );
    expect(screen.getByTestId("tab-home")).toBeOnTheScreen();
  });

  it("names the Administrator's home Inicio", async () => {
    const fetcher = routeFetcher({
      "/api/v1/staff-members/current": () =>
        jsonResponse(staffMember("administrator", "Paola Mendoza")),
      "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
      "/api/v1/administrator/payments/pending": () => jsonResponse([]),
    });
    const screen = await render(<App runtime={createStaffRuntime(fetcher, "administrator")} />);

    await waitFor(() => expect(screen.getByRole("header", { name: "Inicio" })).toBeOnTheScreen());
    expect(screen.getByTestId("tab-home")).toBeOnTheScreen();
    expect(screen.queryByTestId("tab-payments")).toBeNull();
  });
});
