import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import App from "../../App";
import { assistant, assistantRoutes, from, session, until } from "../assistant/assistant-fixtures";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import {
  balonesFault,
  faultsApi,
  reformerFault,
  withFaults,
} from "./equipment-faults-test-support";

jest.setTimeout(60_000);

const coordinator = { ...assistant, id: "staff-9", name: "Carolina Rivas", role: "coordinator" };
const daySessions = `/api/v1/sessions?branchId=branch-centro&from=${encodeURIComponent(from)}&until=${encodeURIComponent(until)}&limit=100&includeCancelled=true`;

// Audit E1 (decision 7, H06T): on a tablet the chosen open fault stands
// beside Fallas de equipos; resolving it there keeps the list in place.
describe("Fallas de equipos on a tablet", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("shows the first open fault beside the list and resolves it in the panel", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const api = faultsApi({
      "branch-centro": { open: [reformerFault, balonesFault], resolved: [] },
    });
    const fetcher = withFaults(
      routeFetcher({
        ...assistantRoutes(),
        "/api/v1/staff-members/current": () => jsonResponse(coordinator),
        "/api/v1/administrator/contact-alerts": () => jsonResponse({ items: [], totalItems: 0 }),
        [daySessions]: () => jsonResponse([session]),
      }),
      api,
    );
    const screen = await render(<App runtime={createStaffRuntime(fetcher, "coordinator")} />);
    await fireEvent.press(await screen.findByTestId("tab-schedule"));
    await fireEvent.press(await screen.findByRole("button", { name: /^Fallas de equipos/ }));

    const detail = () => within(screen.getByTestId("list-detail-detail"));
    // Redesign E-H06T: beside the list the subtitle is «Falla abierta» alone.
    expect(await screen.findByText("Falla abierta")).toBeOnTheScreen();
    expect(screen.queryByText("Falla abierta · Centro")).toBeNull();
    expect(screen.getByTestId("fault-issue-reformer")).toHaveStyle({ backgroundColor: "#93615D" });
    expect(detail().queryByRole("button", { name: /^Volver/ })).toBeNull();

    await fireEvent.press(detail().getByRole("button", { name: "Marcar resuelta" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Sí, marcar resuelta" }));

    expect(await screen.findByText("Marcamos resuelta la falla del Reformer 2.")).toBeOnTheScreen();
    expect(api.resolved).toEqual(["issue-reformer"]);
    await waitFor(() => expect(screen.queryByTestId("fault-issue-reformer")).toBeNull());
    expect(screen.getByRole("header", { name: "Fallas de equipos" })).toBeOnTheScreen();
  });

  // E-H10 (rule R01): with no fault beside it, «Resueltas» is one centred column.
  it("starts the title where the column does on «Resueltas»", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1194, height: 834, scale: 2, fontScale: 1 });
    const fetcher = withFaults(
      routeFetcher({
        ...assistantRoutes(),
        "/api/v1/staff-members/current": () => jsonResponse(coordinator),
        "/api/v1/administrator/contact-alerts": () => jsonResponse({ items: [], totalItems: 0 }),
        [daySessions]: () => jsonResponse([session]),
      }),
      faultsApi({ "branch-centro": { open: [reformerFault], resolved: [] } }),
    );
    const screen = await render(<App runtime={createStaffRuntime(fetcher, "coordinator")} />);
    await fireEvent.press(await screen.findByTestId("tab-schedule"));
    await fireEvent.press(await screen.findByRole("button", { name: /^Fallas de equipos/ }));
    const faults = () => within(screen.getByTestId("equipment-faults"));
    expect(await screen.findByText("Falla abierta")).toBeOnTheScreen();
    expect(faults().queryByTestId("back-bar-block-content")).toBeNull();

    await fireEvent.press(screen.getByRole("tab", { name: "Resueltas" }));

    expect(await screen.findByText("Sin fallas resueltas")).toBeOnTheScreen();
    expect(faults().getByTestId("back-bar-block-content")).toHaveStyle({ maxWidth: 560 });
  });
});
