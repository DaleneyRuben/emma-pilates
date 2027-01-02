import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache, boliviaCivilDate, civilDateRange } from "@pilates/mobile-core";

import { Dimensions } from "react-native";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import { measureCard } from "../card-drawing-test-support";
import { assistant, assistantRoutes, minute, session } from "./assistant-fixtures";

jest.setTimeout(20_000);

const { from, until } = civilDateRange(boliviaCivilDate(new Date()));
const todayUrl = (branchId: string) =>
  `/api/v1/sessions?branchId=${branchId}&from=${encodeURIComponent(from)}&until=${encodeURIComponent(until)}&limit=100&includeAttendees=true`;
const at = (minutes: number) => new Date(Date.now() + minutes * minute);
const classAt = (id: string, minutes: number, extra: Partial<typeof session> = {}) => ({
  ...session,
  id,
  startsAt: at(minutes).toISOString(),
  endsAt: at(minutes + 50).toISOString(),
  ...extra,
});

const started = classAt("session-early", -20, { classTypeName: "Mat Pilates" });
const next = {
  ...classAt("session-next", 20, { classTypeName: "Mat Pilates", bookedCount: 3, capacity: 8 }),
  attendeeInitials: ["LF", "EP", "MP"],
};
const later = classAt("session-later", 240, { classTypeName: "Reformer Pilates" });

function todayRoutes(overrides: Parameters<typeof routeFetcher>[0] = {}) {
  return {
    ...assistantRoutes(),
    [todayUrl("branch-centro")]: () => jsonResponse([started, next, later]),
    "/api/v1/staff/invoices?filter=pending": () =>
      jsonResponse({ items: [{ paymentId: "payment-1" }, { paymentId: "payment-2" }] }),
    "/api/v1/cash-closes/today?branchId=branch-centro": () =>
      jsonResponse({
        branchId: "branch-centro",
        businessDate: boliviaCivilDate(new Date()),
        expectedCentavos: 0,
        cashPaymentCount: 0,
        close: null,
      }),
    ...overrides,
  };
}

async function openToday(routes = todayRoutes(), title = "Hoy en Centro") {
  const screen = await render(
    <App runtime={createStaffRuntime(routeFetcher(routes), "assistant")} />,
  );
  await waitFor(() => expect(screen.getByRole("header", { name: title })).toBeOnTheScreen());
  return screen;
}

describe("Hoy, the Assistant's first tab (E7 pick A)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  // Common cause A: with no answer about the cash, the row does not ask to close it.
  it("does not ask to close a cash it could not read", async () => {
    const screen = await openToday(
      todayRoutes({
        "/api/v1/cash-closes/today?branchId=branch-centro": () =>
          jsonResponse({ code: "internal_error", status: 500 }, 500),
      }),
    );

    const row = within(await screen.findByTestId("today-cash-close"));
    await waitFor(() => expect(row.getByText("Caja de hoy")).toBeOnTheScreen());
    expect(row.queryByText("Cerrar caja")).toBeNull();
    expect(row.queryByText("Ya está cerrada")).toBeNull();
  });

  it("opens on «Hoy en <sucursal>» with the search, the bell and five tabs", async () => {
    const screen = await openToday();

    expect(screen.getByText(/^Asistente · /)).toBeOnTheScreen();
    expect(screen.getByPlaceholderText("Nombre, teléfono o correo")).toBeOnTheScreen();
    expect(screen.getByTestId("notification-bell")).toBeOnTheScreen();
    const tabs = screen
      .getAllByTestId(/^tab-/)
      .map((tab) => String(tab.props.accessibilityLabel).split(",")[0]);
    expect(tabs).toEqual(["Hoy", "Clientas", "Horario", "Caja", "Perfil"]);
  });

  it("leads with the next class and who is coming, then the later ones", async () => {
    const screen = await openToday();

    const hero = await screen.findByTestId("today-session-session-next");
    expect(within(hero).getByText(/^\d{2}:\d{2} · Mat Pilates$/)).toBeOnTheScreen();
    expect(within(hero).getByText("3/8 reservas")).toBeOnTheScreen();
    expect(within(hero).getAllByTestId("hero-attendee")).toHaveLength(3);
    // Redesign E-S01: the class drawing on the card and the places as a plain label.
    const restore = await measureCard(within(hero).getByText(/^\d{2}:\d{2} · Mat Pilates$/));
    expect(
      within(hero).getByTestId("today-session-session-next-figure", {
        includeHiddenElements: true,
      }),
    ).toBeOnTheScreen();
    await restore();
    expect(within(hero).getByText("3/8 reservas")).toHaveStyle({ color: "#6A4643" });
    expect(within(screen.getByTestId("today-later")).getByText("Reformer Pilates")).toBeTruthy();
    expect(screen.queryByTestId("schedule-session-session-early")).toBeNull();
  });

  it("lists what is still to do and opens it", async () => {
    const screen = await openToday();

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Facturas por subir, 2" })).toBeOnTheScreen(),
    );
    // Redesign E-S01: the count pill says it, so neither row has a detail line.
    expect(screen.queryByText("Al final del día")).toBeNull();
    expect(screen.queryByText(/facturas? pendientes?/)).toBeNull();
    // Redesign E-S01: «Pendientes» is the group's title, each row's icon on a disc.
    expect(screen.getByRole("header", { name: "Pendientes" })).toHaveStyle({ fontSize: 20 });
    expect(
      within(screen.getByTestId("today-pending")).getAllByTestId("plain-row-disc", {
        includeHiddenElements: true,
      }),
    ).toHaveLength(2);
    await fireEvent.press(screen.getByTestId("today-cash-close"));
    await waitFor(() =>
      expect(screen.getByText("Hoy no hubo pagos en efectivo")).toBeOnTheScreen(),
    );
  });

  it("opens the next class and a later one on «Clase», back to «Hoy» (E-H12)", async () => {
    const screen = await openToday();

    await fireEvent.press(await screen.findByTestId("today-session-session-next"));
    expect(await screen.findByTestId("class-roster")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Volver a Hoy" }));
    await waitFor(() => expect(screen.queryByTestId("class-roster")).toBeNull());
    await fireEvent.press(await screen.findByTestId("schedule-session-session-later"));
    expect(await screen.findByTestId("class-roster")).toBeOnTheScreen();
  });

  it("opens a Client's file from the search", async () => {
    const screen = await openToday();

    await fireEvent.changeText(screen.getByPlaceholderText("Nombre, teléfono o correo"), "luc");
    await fireEvent.press(
      await screen.findByRole("button", { name: /^Ver clienta Lucía Fernández/ }),
    );
    await waitFor(() => expect(screen.getByLabelText("Lucía Fernández")).toBeOnTheScreen());
  });

  it("keeps «Nueva clienta»", async () => {
    const screen = await openToday();

    await fireEvent.press(screen.getByRole("button", { name: "Nueva clienta" }));
    await waitFor(() => expect(screen.getByLabelText("Nueva clienta")).toBeOnTheScreen());
  });

  // R12: one button to create a Client, the same on the day and under a search.
  it("draws «Nueva clienta» the same on the day and under a search", async () => {
    const screen = await openToday();
    const link = () => screen.getByTestId("client-search-new-client");
    expect(link()).toHaveStyle({ minHeight: 52 });

    await fireEvent.changeText(screen.getByPlaceholderText("Nombre, teléfono o correo"), "luc");
    await screen.findByRole("button", { name: /^Ver clienta Lucía Fernández/ });

    expect(link()).toHaveStyle({ minHeight: 52 });
  });

  it("follows the Branch picked when she works at several, titled «Hoy» (E-S01a)", async () => {
    const urubo = { id: "branch-urubo", name: "Urubó" };
    const screen = await openToday(
      todayRoutes({
        "/api/v1/staff-members/current": () =>
          jsonResponse({ ...assistant, branches: [...assistant.branches, urubo] }),
        [todayUrl("branch-urubo")]: () =>
          jsonResponse([{ ...classAt("session-urubo", 30), branchId: "branch-urubo" }]),
      }),
      "Hoy",
    );

    // The branch field under the title names the Branch, so the title doesn't.
    expect(screen.queryByRole("header", { name: "Hoy en Centro" })).toBeNull();
    await fireEvent.press(screen.getByTestId("branch-field"));
    await fireEvent.press(await screen.findByText("Urubó"));
    await waitFor(() => expect(screen.getByRole("header", { name: "Hoy" })).toBeOnTheScreen());
    expect(await screen.findByTestId("today-session-session-urubo")).toBeOnTheScreen();
  });
});

describe("Hoy on the Assistant's tablet", () => {
  beforeEach(() => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
  });

  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("caps the day's width and opens a Client's file in Clientas' panel", async () => {
    const screen = await openToday();

    expect(screen.getByTestId("assistant-centered-card")).toHaveStyle({ maxWidth: 640 });
    // 10A: the header keeps the day's edges.
    expect(screen.getByTestId("root-header-content")).toHaveStyle({ maxWidth: 640 });
    await fireEvent.changeText(screen.getByPlaceholderText("Nombre, teléfono o correo"), "luc");
    await fireEvent.press(
      await screen.findByRole("button", { name: /^Ver clienta Lucía Fernández/ }),
    );
    await waitFor(() => expect(screen.getByLabelText("Lucía Fernández")).toBeOnTheScreen());
    expect(screen.getByLabelText("Buscar clienta")).toBeOnTheScreen();
  });

  // Audit 5-05: the form went back to Hoy with no sign that it worked.
  it("opens in Clientas the file of the Client created from Hoy", async () => {
    const screen = await openToday(
      todayRoutes({
        "POST /api/v1/assistant/client-invitations": () =>
          jsonResponse(
            { status: "invited", clientId: "client-lucia", email: "ana@example.com" },
            201,
          ),
      }),
    );

    await fireEvent.press(screen.getByText("Nueva clienta"));
    await waitFor(() => expect(screen.getByLabelText("Nueva clienta")).toBeOnTheScreen());
    await fireEvent.changeText(screen.getByLabelText("Nombre"), "Lucía Fernández");
    await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "ana@example.com");
    await fireEvent.changeText(screen.getByLabelText("Celular"), "70000001");
    await fireEvent.press(screen.getByRole("radio", { name: "Instagram" }));
    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));

    await waitFor(() => expect(screen.getByLabelText("Lucía Fernández")).toBeOnTheScreen());
    expect(screen.getByLabelText("Buscar clienta")).toBeOnTheScreen();
  });
});

// E-S01c: while today's classes load, the next class's main card holds its
// place (150 tall) and «Pendientes» follows it.
describe("Hoy while the classes load", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("draws the main card's bone alone", async () => {
    const screen = await openToday(
      todayRoutes({
        [todayUrl("branch-centro")]: () => new Promise<never>(() => {}) as unknown as Response,
      }),
    );

    const loading = screen.getByRole("progressbar", { name: "Cargando las clases de hoy" });
    expect(within(loading).getByTestId("skeleton-main-card")).toHaveStyle({ height: 150 });
    expect(within(loading).queryByTestId("skeleton-list")).toBeNull();
  });
});
