import { cleanup, fireEvent, render, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { assistant, assistantRoutes, from, session, until } from "../assistant/assistant-fixtures";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import {
  balonesFault,
  faultsApi,
  reformerFault,
  withFaults,
} from "./equipment-faults-test-support";

jest.setTimeout(20_000);

const hour = 60 * 60_000;
const coordinator = {
  ...assistant,
  id: "staff-9",
  name: "Carolina Rivas",
  role: "coordinator",
  branches: [
    { id: "branch-centro", name: "Centro" },
    { id: "branch-equipetrol", name: "Equipetrol" },
  ],
};
const daySessions = `/api/v1/sessions?branchId=branch-centro&from=${encodeURIComponent(from)}&until=${encodeURIComponent(until)}&limit=100&includeCancelled=true`;

async function openFaultsFromHorario(faults: Parameters<typeof faultsApi>[0]) {
  const fetcher = withFaults(
    routeFetcher({
      ...assistantRoutes(),
      "/api/v1/staff-members/current": () => jsonResponse(coordinator),
      "/api/v1/administrator/contact-alerts": () => jsonResponse({ items: [], totalItems: 0 }),
      [daySessions]: () => jsonResponse([session]),
    }),
    faultsApi(faults),
  );
  const screen = await render(<App runtime={createStaffRuntime(fetcher, "coordinator")} />);
  await fireEvent.press(await screen.findByTestId("tab-schedule"));
  await fireEvent.press(await screen.findByRole("button", { name: /^Fallas de equipos, \d/ }));
  await screen.findByTestId("equipment-faults");
  return screen;
}

// Item 11's walk: the count sums every Branch, so the row opens the Branch
// that has the open faults, not the first one.
describe("Fallas de equipos opens the Branch with the open faults", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("opens the only Branch with open faults", async () => {
    const screen = await openFaultsFromHorario({
      "branch-centro": { open: [], resolved: [] },
      "branch-equipetrol": { open: [reformerFault], resolved: [] },
    });

    expect(await screen.findByTestId("fault-issue-reformer")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Sucursal: Equipetrol" })).toBeOnTheScreen();
  });

  it("opens the Branch with the most, then the one whose fault is oldest", async () => {
    const older = { ...balonesFault, reportedAt: new Date(Date.now() - 30 * hour).toISOString() };
    const screen = await openFaultsFromHorario({
      "branch-centro": { open: [reformerFault], resolved: [] },
      "branch-equipetrol": { open: [older], resolved: [] },
    });

    expect(await screen.findByTestId("fault-issue-balones")).toBeOnTheScreen();
  });

  it("shows each Branch's open count on the Branch choice", async () => {
    const screen = await openFaultsFromHorario({
      "branch-centro": { open: [], resolved: [] },
      "branch-equipetrol": { open: [reformerFault, balonesFault], resolved: [] },
    });

    await fireEvent.press(screen.getByRole("button", { name: "Sucursal: Equipetrol" }));
    const choices = within(screen.getByTestId("branch-field-options"));
    expect(choices.getByText("Centro")).toBeOnTheScreen();
    expect(choices.getByText("Equipetrol · 2")).toBeOnTheScreen();
  });
});
