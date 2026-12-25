import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { boliviaCivilDate, civilDateRange, clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

const minute = 60_000;
const startsAt = new Date(Date.now() + 3 * 60 * minute);
const session = {
  availableSeats: 6,
  bookedCount: 6,
  branchId: "branch-centro",
  capacity: 12,
  classTypeId: "class-reformer",
  classTypeName: "Reformer Pilates",
  endsAt: new Date(startsAt.getTime() + 50 * minute).toISOString(),
  id: "session-1",
  startsAt: startsAt.toISOString(),
  trainerName: "Emma Vargas",
  trainerStaffMemberId: "trainer-1",
  waitlistCount: 0,
};
const { from, until } = civilDateRange(boliviaCivilDate(new Date()));

const routes = (sessions: () => unknown[], extra: Parameters<typeof routeFetcher>[0] = {}) => ({
  "/api/v1/staff-members/current": () =>
    jsonResponse({
      branches: [],
      email: "paola.mendoza@example.com",
      id: "staff-2",
      name: "Paola Mendoza",
      phone: null,
      role: "administrator",
    }),
  "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
  "/api/v1/administrator/payments/pending": () => jsonResponse([]),
  "/api/v1/branches": () =>
    jsonResponse([{ address: "Calle Ayacucho 245", id: "branch-centro", name: "Centro" }]),
  "/api/v1/class-types": () =>
    jsonResponse([
      { description: "", durationMinutes: 50, id: "class-reformer", name: "Reformer Pilates" },
    ]),
  [`/api/v1/sessions?branchId=branch-centro&from=${encodeURIComponent(from)}&until=${encodeURIComponent(until)}&limit=100&includeCancelled=true`]:
    () => jsonResponse(sessions()),
  ...extra,
});

// Audit E1 (decision 7, H02T): on a tablet the chosen class's cancellation
// stands beside the list. Audit SC-14 (E-D14T): the list keeps the «Próxima»
// hero, the other classes are rows (the chosen one filled); another tap
// moves the panel to that class.
describe("Cancelar una clase on a tablet", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("keeps the next class's hero beside the panel and moves the panel on a tap", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const later = {
      ...session,
      bookedCount: 4,
      id: "session-2",
      startsAt: new Date(startsAt.getTime() + 60 * minute).toISOString(),
    };
    const fetcher = routeFetcher(routes(() => [session, later]));
    const screen = await render(<App runtime={createStaffRuntime(fetcher, "administrator")} />);
    await fireEvent.press(await screen.findByTestId("tab-schedule", {}, { timeout: 10_000 }));
    await fireEvent.press(await screen.findByRole("button", { name: "Cancelar una clase" }));

    const detail = () => within(screen.getByTestId("list-detail-detail"));
    const list = () => within(screen.getByTestId("list-detail-list"));
    // E-D12aT: until a class is chosen the list stretches, the hero on top, no panel.
    await waitFor(() => expect(screen.getByTestId("next-class-hero")).toBeOnTheScreen());
    expect(screen.queryByTestId("list-detail-detail")).toBeNull();

    // E-D14T: a row opens the panel beside the list, filled, the hero still there.
    await fireEvent.press(screen.getByTestId("cancel-class-card-session-2"));
    await waitFor(() => expect(detail().getByText("Se cancelan las 4 reservas")).toBeOnTheScreen());
    // E-D14T: each consequence's glyph in its 40 pt rosa 100 disc.
    expect(detail().getAllByTestId("icon-row-disc")).toHaveLength(3);
    expect(screen.getByTestId("cancel-class-card-session-2")).toHaveStyle({
      backgroundColor: "#93615D",
    });
    expect(list().getByTestId("next-class-hero")).toBeOnTheScreen();

    // Redesign round 2 (E-D14T): no «Volver» in the panel, and the Trainer
    // without the Branch, which the filters already name.
    expect(detail().queryByRole("button", { name: "Volver" })).toBeNull();
    expect(detail().getByText("Emma Vargas")).toBeOnTheScreen();
    expect(detail().queryByText("Emma Vargas · Centro")).toBeNull();

    // The hero opens its own class in the panel and is marked as the one open.
    await fireEvent.press(screen.getByTestId("cancel-class-card-session-1"));
    await waitFor(() => expect(detail().getByText("Se cancelan las 6 reservas")).toBeOnTheScreen());
    expect(list().getByTestId("next-class-hero")).toBeOnTheScreen();
    expect(screen.getByTestId("cancel-class-card-session-1")).toBeSelected();
    expect(screen.getByTestId("cancel-class-card-session-1")).toHaveStyle({
      outlineColor: "#C8A09D",
      outlineWidth: 3,
    });
  });

  // Audit 2-119: with every Branch in the list, the panel says which one it cancels in.
  it("names the Branch in the panel when the list shows them all", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const later = {
      ...session,
      id: "session-2",
      startsAt: new Date(startsAt.getTime() + 60 * minute).toISOString(),
    };
    const branch = (id: string, name: string) => ({ address: "Calle Ayacucho 245", id, name });
    const sessionsPath = (query: string) =>
      `/api/v1/sessions?${query}from=${encodeURIComponent(from)}&until=${encodeURIComponent(until)}&limit=100&includeCancelled=true`;
    const fetcher = routeFetcher(
      routes(() => [session, later], {
        "/api/v1/branches": () =>
          jsonResponse([branch("branch-centro", "Centro"), branch("branch-sur", "Achumani")]),
        [sessionsPath("").replace("/v1/", "/v1/administrator/")]: () =>
          jsonResponse([session, later].map((one) => ({ ...one, branchName: "Centro" }))),
      }),
    );
    const screen = await render(<App runtime={createStaffRuntime(fetcher, "administrator")} />);
    await fireEvent.press(await screen.findByTestId("tab-schedule", {}, { timeout: 10_000 }));
    await fireEvent.press(await screen.findByRole("button", { name: "Cancelar una clase" }));
    await fireEvent.press(await screen.findByRole("button", { name: /^Sucursal/ }));
    await fireEvent.press(await screen.findByText("Todas las sucursales"));

    await fireEvent.press(await screen.findByTestId("cancel-class-card-session-2"));

    const detail = within(await screen.findByTestId("list-detail-detail"));
    expect(await detail.findByText("Emma Vargas · Centro")).toBeOnTheScreen();
  });

  // Review of #437: the cancelled class stays in the panel with «Clase
  // cancelada»; the next class's red button never takes its place.
  it("keeps a cancelled class and its confirmation in the panel", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const later = {
      ...session,
      id: "session-2",
      startsAt: new Date(startsAt.getTime() + 60 * minute).toISOString(),
    };
    let sessions = [session, later];
    const fetcher = routeFetcher(
      routes(() => sessions, {
        "POST /api/v1/administrator/sessions/session-1/cancel": () => {
          sessions = [{ ...session, cancellation: { reason: "minimum" } } as typeof session, later];
          return jsonResponse({ affectedBookings: 6 }, 201);
        },
      }),
    );
    const screen = await render(<App runtime={createStaffRuntime(fetcher, "administrator")} />);
    await fireEvent.press(await screen.findByTestId("tab-schedule", {}, { timeout: 10_000 }));
    await fireEvent.press(await screen.findByRole("button", { name: "Cancelar una clase" }));
    const detail = () => within(screen.getByTestId("list-detail-detail"));
    await fireEvent.press(await screen.findByTestId("cancel-class-card-session-1"));
    await waitFor(() => expect(detail().getByText("Se cancelan las 6 reservas")).toBeOnTheScreen());

    await fireEvent.press(detail().getByRole("button", { name: "Sí, cancelar clase" }));

    await waitFor(() => expect(detail().getByText("Clase cancelada")).toBeOnTheScreen());
    expect(detail().queryByRole("button", { name: "Sí, cancelar clase" })).toBeNull();
  });
});
