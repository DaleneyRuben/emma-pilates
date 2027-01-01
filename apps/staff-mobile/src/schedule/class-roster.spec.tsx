import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { Dimensions } from "react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { assistant, sessionDetail } from "../assistant/assistant-fixtures";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import { sessionRoster } from "../test-support/usability-fixtures";
import {
  administrator,
  classRosterRoutes,
  coordinator,
  fabiola,
  fullDetail,
  mariana,
  paola,
  rosterPath,
  sofia,
} from "./class-roster-fixtures";

jest.setTimeout(20_000);

// ST-ADMIN-HOME teaches CancelSession its `{sessionId}` param; here it shows what it got.
jest.mock("../administrator/cancel-session-screen", () => {
  const { Text: MockText } =
    jest.requireActual<typeof import("@pilates/mobile-core")>("@pilates/mobile-core");
  return {
    CancelSessionScreen: ({ route }: { route: { params: unknown } }) => (
      <MockText testID="cancel-session-params" variant="cuerpo">
        {JSON.stringify(route.params)}
      </MockText>
    ),
  };
});

type Role = "administrator" | "assistant" | "coordinator";
type Route = (init?: RequestInit) => Response;

async function openClass(role: Role, profile: unknown, extra: Record<string, Route> = {}) {
  const fetcher = routeFetcher(classRosterRoutes(profile, extra));
  const screen = await render(<App runtime={createStaffRuntime(fetcher, role)} />);
  await fireEvent.press(await screen.findByTestId("tab-schedule", {}, { timeout: 10_000 }));
  await fireEvent.press(await screen.findByTestId("schedule-session-session-1"));
  await waitFor(() => expect(screen.getByTestId("class-roster")).toBeOnTheScreen());
  await waitFor(() => expect(screen.getByText("Mariana Peña")).toBeOnTheScreen());
  return { fetcher, screen };
}

describe("Clase (E-H12/H13)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  // Audit 2-125: the server takes an arrival on the day of the class only.
  it("offers no «Llegó» for a class of another day", async () => {
    const day = 24 * 60 * 60_000;
    const { screen } = await openClass("assistant", assistant, {
      "/api/v1/sessions/session-1": () =>
        jsonResponse({
          ...sessionDetail,
          startsAt: new Date(Date.parse(sessionDetail.startsAt) + 2 * day).toISOString(),
          endsAt: new Date(Date.parse(sessionDetail.endsAt) + 2 * day).toISOString(),
        }),
    });

    expect(screen.queryByRole("button", { name: "Mariana Peña: Llegó" })).toBeNull();
    expect(screen.getAllByText("Sin llegar").length).toBeGreaterThan(0);
  });

  it("opens the class from Horario with who comes and «Llegó» for the Assistant", async () => {
    // Jest's phone has type at 2, where the drawing leaves (R06).
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 390, height: 844, scale: 3, fontScale: 1 });
    const { screen } = await openClass("assistant", assistant);

    expect(screen.getByRole("button", { name: /Horario/ })).toBeOnTheScreen();
    expect(screen.getByText(/^Reformer Pilates · \d{2}:\d{2}$/)).toBeOnTheScreen();
    const hero = within(screen.getByTestId("class-roster-hero"));
    expect(hero.getByText("Hoy · Centro")).toBeOnTheScreen();
    expect(hero.getByText("Emma Vargas")).toBeOnTheScreen();
    expect(hero.getByText("6/12")).toBeOnTheScreen();
    expect(hero.getByText("reservas")).toBeOnTheScreen();
    expect(
      hero.getByTestId("class-roster-figure", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
    expect(hero.getByTestId("capacity-track")).toHaveStyle({ backgroundColor: "#EFE1DD" });

    expect(screen.getByText("Reservadas")).toBeOnTheScreen();
    expect(
      within(screen.getByTestId("class-roster-booking-booking-mariana")).getByText("9.ª clase"),
    ).toBeOnTheScreen();
    expect(
      within(screen.getByTestId("class-roster-booking-booking-paola")).getByText("Primera clase"),
    ).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Mariana Peña: Llegó" })).not.toBeSelected();
    // E-H12: a small button's label at 84 wide, not a tag's.
    expect(screen.getByRole("button", { name: "Mariana Peña: Llegó" })).toHaveStyle({
      minWidth: 84,
    });
    expect(
      within(screen.getByRole("button", { name: "Mariana Peña: Llegó" })).getByText("Llegó"),
    ).toHaveStyle({ fontSize: 14 });
    const arrived = screen.getByRole("button", { name: "Sofía Guzmán: Llegó" });
    expect(arrived).toBeSelected();
    expect(within(arrived).getByTestId("glyph-check", { includeHiddenElements: true })).toHaveProp(
      "stroke",
      "#FFFDFA",
    );
    // Tester OBS6: an empty waitlist draws no bare «Lista de espera» title.
    expect(screen.queryByText("Lista de espera")).toBeNull();
    expect(screen.getByRole("button", { name: "Agregar una clienta" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Cancelar esta clase" })).toBeNull();
  });

  it("marks «Llegó» with an undo notice that takes it back", async () => {
    const arrival = jest.fn(() => jsonResponse({ arrivedAt: "2026-12-10T14:58:00.000Z" }));
    const undo = jest.fn(() => new Response(null, { status: 204 }));
    const { screen } = await openClass("assistant", assistant, {
      "PUT /api/v1/assistant/bookings/booking-paola/arrival": arrival,
      "DELETE /api/v1/assistant/bookings/booking-paola/arrival": undo,
    });

    await fireEvent.press(screen.getByRole("button", { name: "Paola Méndez: Llegó" }));

    await waitFor(() => expect(arrival).toHaveBeenCalledTimes(1));
    expect(screen.getByRole("button", { name: "Paola Méndez: Llegó" })).toBeSelected();
    const toast = within(await screen.findByTestId("undo-toast"));
    // OQ-18 (a): the same single line on a phone and a tablet.
    expect(toast.getByText("Paola Méndez llegó")).toBeOnTheScreen();
    expect(toast.queryByText(/Asistió/)).toBeNull();

    await fireEvent.press(toast.getByText("Deshacer"));
    await waitFor(() => expect(undo).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Paola Méndez: Llegó" })).not.toBeSelected(),
    );
  });

  it("takes back an arrival when she taps a marked «Llegó»", async () => {
    const undo = jest.fn(() => new Response(null, { status: 204 }));
    const { screen } = await openClass("assistant", assistant, {
      "DELETE /api/v1/assistant/bookings/booking-sofia/arrival": undo,
    });

    await fireEvent.press(screen.getByRole("button", { name: "Sofía Guzmán: Llegó" }));

    await waitFor(() => expect(undo).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Sofía Guzmán: Llegó" })).not.toBeSelected(),
    );
  });

  it("keeps the mark as it was and says so when the arrival fails", async () => {
    const { screen } = await openClass("assistant", assistant, {
      "PUT /api/v1/assistant/bookings/booking-paola/arrival": () =>
        jsonResponse({ code: "server_error", status: 500 }, 500),
    });

    await fireEvent.press(screen.getByRole("button", { name: "Paola Méndez: Llegó" }));

    expect(await screen.findByText("No pudimos marcar la llegada.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Paola Méndez: Llegó" })).not.toBeSelected();
  });

  // Audit 2-125: it was taking the arrival away, not marking it.
  it("says the arrival could not be taken back", async () => {
    const { screen } = await openClass("assistant", assistant, {
      "DELETE /api/v1/assistant/bookings/booking-sofia/arrival": () =>
        jsonResponse({ code: "server_error", status: 500 }, 500),
    });

    await fireEvent.press(screen.getByRole("button", { name: "Sofía Guzmán: Llegó" }));

    expect(await screen.findByText("No pudimos quitar la llegada.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Sofía Guzmán: Llegó" })).toBeSelected();
  });

  // R04: the branch stands on the main screens alone.
  it("draws no branch behind a class", async () => {
    const { screen } = await openClass("assistant", assistant);
    expect(screen.queryByTestId("ground-decoration-rama")).toBeNull();
    await cleanup();
    clearMobileQueryCache();

    const other = await openClass("administrator", administrator);
    expect(other.screen.queryByTestId("ground-decoration-rama")).toBeNull();
  });

  it("opens a Client's file from her name", async () => {
    const { screen } = await openClass("assistant", assistant, {
      "/api/v1/assistant/clients/client-mariana": () =>
        jsonResponse({
          client: {
            ...assistant,
            id: "client-mariana",
            name: "Mariana Peña",
            accountStatus: "active",
          },
          subscription: { status: "none", subscription: null },
          nextBooking: null,
          recentHistory: [],
          creditAvailableCentavos: 0,
        }),
    });

    // R11: the name that opens her file is in the links' rose.
    expect(screen.getByText("Mariana Peña")).toHaveStyle({ color: "#93615D" });
    await fireEvent.press(screen.getByRole("button", { name: "Ver clienta Mariana Peña" }));

    await waitFor(() => expect(screen.queryByTestId("class-roster")).toBeNull());
  });

  it.each([
    ["administrator", administrator],
    ["coordinator", coordinator],
  ] as const)(
    "shows the %s arrivals read-only, the waitlist and the cancel",
    async (role, profile) => {
      const { screen } = await openClass(role, profile, {
        [rosterPath]: () =>
          jsonResponse(sessionRoster([mariana, paola, sofia], { waitlist: [fabiola] })),
      });

      // Audit 2-130 (E-H13): the count beside the day, no big figure or bar; how many wait.
      const hero = within(screen.getByTestId("class-roster-hero"));
      expect(hero.getByText(/^\d+\/\d+ reservas$/)).toBeOnTheScreen();
      expect(hero.queryByTestId("capacity-track")).toBeNull();
      expect(screen.getByText("Lista de espera · 1")).toBeOnTheScreen();
      expect(screen.queryByRole("button", { name: /: Llegó$/ })).toBeNull();
      const sofiaRow = within(screen.getByTestId("class-roster-booking-booking-sofia"));
      expect(sofiaRow.getByText("Llegó")).toBeOnTheScreen();
      const marianaRow = within(screen.getByTestId("class-roster-booking-booking-mariana"));
      expect(marianaRow.getByText("Sin llegar")).toBeOnTheScreen();
      // OQ-17 (a): «1.ª en la lista», as «9.ª clase».
      const waitlist = within(screen.getByTestId("class-roster-waitlist-waitlist-fabiola"));
      expect(waitlist.getByText("Fabiola Torrez")).toBeOnTheScreen();
      expect(waitlist.getByText("1.ª en la lista")).toBeOnTheScreen();
      expect(screen.getByRole("button", { name: "Agregar una clienta" })).toBeOnTheScreen();

      await fireEvent.press(screen.getByRole("button", { name: "Cancelar esta clase" }));
      expect(await screen.findByTestId("cancel-session-params")).toHaveTextContent(
        JSON.stringify({ sessionId: "session-1" }),
      );
    },
  );

  it("reads a full class as «Llena» with its waitlist", async () => {
    const { screen } = await openClass("assistant", assistant, {
      "/api/v1/sessions/session-1": () => jsonResponse(fullDetail),
    });

    const hero = within(screen.getByTestId("class-roster-hero"));
    expect(hero.getByText("Llena")).toBeOnTheScreen();
    expect(hero.getByText("12/12")).toBeOnTheScreen();
    expect(hero.getByText("reservas · 1 en espera")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Anotar en lista de espera" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Agregar una clienta" })).toBeNull();
  });

  // Audit V02-06: the button stayed and answered «Solo puedes reservar en tus sucursales».
  it.each([
    ["assistant", assistant],
    ["administrator", administrator],
  ] as const)("says the waitlist is closed 2 h 30 before the class (%s)", async (role, profile) => {
    const { screen } = await openClass(role, profile, {
      "/api/v1/sessions/session-1": () =>
        jsonResponse({
          ...fullDetail,
          startsAt: new Date(Date.now() + 2 * 3_600_000).toISOString(),
        }),
    });

    expect(await screen.findByText("La lista de espera ya está cerrada.")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Anotar en lista de espera" })).toBeNull();
  });

  it("says when nobody has booked", async () => {
    const screen = await render(
      <App
        runtime={createStaffRuntime(
          routeFetcher(
            classRosterRoutes(assistant, { [rosterPath]: () => jsonResponse(sessionRoster([])) }),
          ),
          "assistant",
        )}
      />,
    );
    await fireEvent.press(await screen.findByTestId("tab-schedule", {}, { timeout: 10_000 }));
    await fireEvent.press(await screen.findByTestId("schedule-session-session-1"));

    expect(await screen.findByText("Sin reservas")).toBeOnTheScreen();
  });
});
