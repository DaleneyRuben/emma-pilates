import { cleanup, fireEvent, render, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import App from "../../App";
import { staffNotificationDestination } from "../notifications/notification-destinations";
import { groupNotifications } from "../notifications/notification-groups";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import {
  balonesFault,
  faultsApi,
  reformerFault,
  withFaults,
} from "./equipment-faults-test-support";

jest.setTimeout(20_000);

const administrator = {
  id: "staff-2",
  name: "Ana Méndez",
  email: "ana@example.com",
  phone: null,
  role: "administrator",
  branches: [],
};
const branches = [
  { id: "branch-centro", name: "Centro", address: "Calle Ayacucho 245" },
  { id: "branch-urubo", name: "Urubó", address: "Condominio Los Tajibos" },
];

// Owner, 2026-11-28 (placement A, E-D01): the Administrator finds the faults
// under «Pausas» in Pagos › Accesos, counted across every Branch.
describe("Fallas de equipos for the Administrator", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("counts the open faults of every Branch under «Pausas» and opens them", async () => {
    const fetcher = withFaults(
      routeFetcher({
        "/api/v1/staff-members/current": () => jsonResponse(administrator),
        "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
        "/api/v1/administrator/payments/pending": () => jsonResponse([]),
        "/api/v1/branches": () => jsonResponse(branches),
      }),
      faultsApi({
        "branch-centro": { open: [reformerFault], resolved: [] },
        "branch-urubo": { open: [balonesFault], resolved: [] },
      }),
    );
    const screen = await render(<App runtime={createStaffRuntime(fetcher, "administrator")} />);

    const row = await screen.findByRole("button", { name: "Fallas, 2, Abiertas" });
    await fireEvent.press(row);

    expect(await screen.findByTestId("equipment-faults")).toBeOnTheScreen();
    expect(await screen.findByTestId("fault-issue-reformer")).toBeOnTheScreen();
  });

  // The fault beside the list is of the first Branch: a tap still opens the other's there.
  it("opens another Branch's fault beside the list on a tablet", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ fontScale: 1, height: 834, scale: 2, width: 1194 });
    const fetcher = withFaults(
      routeFetcher({
        "/api/v1/staff-members/current": () => jsonResponse(administrator),
        "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
        "/api/v1/administrator/payments/pending": () => jsonResponse([]),
        "/api/v1/branches": () => jsonResponse(branches),
      }),
      faultsApi({
        "branch-centro": { open: [reformerFault], resolved: [] },
        "branch-urubo": { open: [balonesFault], resolved: [] },
      }),
    );
    const screen = await render(<App runtime={createStaffRuntime(fetcher, "administrator")} />);
    await fireEvent.press(await screen.findByRole("button", { name: "Fallas, 2, Abiertas" }));
    expect(await screen.findByTestId("list-detail-detail")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Sucursal: Centro" }));
    await fireEvent.press(
      within(screen.getByTestId("branch-field-options")).getByText("Urubó · 1"),
    );
    await fireEvent.press(await screen.findByTestId("fault-issue-balones"));

    const detail = within(await screen.findByTestId("list-detail-detail"));
    expect(detail.getByText("Uno está pinchado y no se infla.")).toBeOnTheScreen();
    jest.restoreAllMocks();
  });

  it("opens the Branch's faults from the push, for both roles", () => {
    for (const [role, tab] of [
      ["administrator", "PaymentsTab"],
      ["coordinator", "HomeTab"],
    ] as const) {
      expect(staffNotificationDestination(role, "equipment_issues", "branch-urubo")).toEqual([
        tab,
        { screen: "EquipmentFaults", params: { branchId: "branch-urubo" }, initial: false },
      ]);
    }
    expect(staffNotificationDestination("trainer", "equipment_issues", "branch-urubo")).toBeNull();
  });

  it("groups several fault notices as «Fallas de equipos»", () => {
    const notice = (id: string) => ({
      id,
      category: "announcement",
      type: "equipment_issue_reported",
      title: "Nueva falla en Centro",
      message: "Reformer 2 · Daniela Ortiz: «No frena»",
      createdAt: "2026-11-28T14:00:00.000Z",
      readAt: null,
      destinationType: "equipment_issues",
      destinationId: "branch-centro",
    });
    const [entry] = groupNotifications([notice("n-1"), notice("n-2")] as never);

    expect(entry).toMatchObject({ kind: "group", label: "2 fallas de equipos" });
  });
});
