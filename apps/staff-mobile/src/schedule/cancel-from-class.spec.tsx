import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import App from "../../App";
import { session, sessionDetail } from "../assistant/assistant-fixtures";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import {
  classRosterRoutes,
  coordinator,
  daySessions,
  roster,
  rosterPath,
} from "./class-roster-fixtures";

jest.setTimeout(20_000);

const failed = "No pudimos cargar la clase.";

// Once cancelled the server no longer finds the class, so nothing behind its
// confirmation may lead back to it.
describe("a class cancelled from its own screen", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  const openSchedule = async () => {
    let cancelled = false;
    const fetcher = routeFetcher(
      classRosterRoutes(coordinator, {
        [daySessions]: () =>
          jsonResponse([
            {
              ...session,
              ...(cancelled ? { cancellation: { reason: null, affectedBookings: 6 } } : {}),
            },
          ]),
        "/api/v1/sessions/session-1": () =>
          cancelled
            ? jsonResponse({ code: "session_not_found", status: 404 }, 404)
            : jsonResponse(sessionDetail),
        [rosterPath]: () => jsonResponse(roster),
        "POST /api/v1/administrator/sessions/session-1/cancel": () => {
          cancelled = true;
          return jsonResponse({ affectedBookings: 6, unreachedClients: [] }, 201);
        },
      }),
    );
    await render(<App runtime={createStaffRuntime(fetcher, "coordinator")} />);
    await fireEvent.press(await screen.findByTestId("tab-schedule"));
    await screen.findByTestId("schedule-session-session-1");
  };
  const askToCancel = async () => {
    await fireEvent.press(await screen.findByRole("button", { name: "Cancelar esta clase" }));
    await screen.findByText("A cada una le queda el aviso en su app");
  };
  const confirm = async () => {
    await fireEvent.press(screen.getByRole("button", { name: "Sí, cancelar clase" }));
    await screen.findByText("Clase cancelada");
  };
  const settle = () => act(async () => new Promise((done) => setTimeout(done, 300)));

  it.each([
    ["«Listo»", () => screen.getByRole("button", { name: "Listo" })],
    ["the back arrow", () => screen.getAllByTestId("back-bar").at(-1)!],
  ])("returns to Horario with %s", async (_, way) => {
    await openSchedule();
    await fireEvent.press(screen.getByTestId("schedule-session-session-1"));
    await askToCancel();
    await confirm();

    await fireEvent.press(way());
    await waitFor(() => expect(screen.queryByText("Clase cancelada")).toBeNull());
    await settle();

    expect(screen.queryByText(failed)).toBeNull();
    expect(screen.queryByTestId("class-roster")).toBeNull();
    expect(screen.getByTestId("schedule-actions")).toBeOnTheScreen();
  });

  it("returns to the class when nothing was cancelled", async () => {
    await openSchedule();
    await fireEvent.press(screen.getByTestId("schedule-session-session-1"));
    await askToCancel();

    await fireEvent.press(screen.getAllByTestId("back-bar").at(-1)!);

    expect(await screen.findByRole("button", { name: "Cancelar esta clase" })).toBeOnTheScreen();
    expect(screen.queryByText(failed)).toBeNull();
  });

  it("leaves another class open when the answer arrives late", async () => {
    let answer: (response: Response) => void = () => undefined;
    const other = { ...session, id: "session-2" };
    const fetcher = routeFetcher(
      classRosterRoutes(coordinator, {
        [daySessions]: () => jsonResponse([session, other]),
        "/api/v1/sessions/session-1": () => jsonResponse(sessionDetail),
        "/api/v1/sessions/session-2": () => jsonResponse({ ...sessionDetail, id: "session-2" }),
        [rosterPath]: () => jsonResponse(roster),
        [rosterPath.replace("session-1", "session-2")]: () => jsonResponse(roster),
        "POST /api/v1/administrator/sessions/session-1/cancel": () =>
          new Promise<Response>((done) => {
            answer = done;
          }) as unknown as Response,
      }),
    );
    await render(<App runtime={createStaffRuntime(fetcher, "coordinator")} />);
    await fireEvent.press(await screen.findByTestId("tab-schedule"));
    await fireEvent.press(await screen.findByTestId("schedule-session-session-1"));
    await askToCancel();
    await fireEvent.press(screen.getByRole("button", { name: "Sí, cancelar clase" }));
    await fireEvent.press(screen.getAllByTestId("back-bar").at(-1)!);
    await settle();
    await fireEvent.press(screen.getAllByTestId("back-bar").at(-1)!);
    await settle();
    await fireEvent.press(await screen.findByTestId("schedule-session-session-2"));
    await screen.findByRole("button", { name: "Cancelar esta clase" });

    await act(async () => answer(jsonResponse({ affectedBookings: 6, unreachedClients: [] }, 201)));
    await settle();

    expect(screen.getByRole("button", { name: "Cancelar esta clase" })).toBeOnTheScreen();
  });

  // V10-26: the pane kept waiting for the class that had just been cancelled.
  it("shows another class of the day beside Horario on a tablet", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const other = { ...session, id: "session-2" };
    let cancelled = false;
    const fetcher = routeFetcher(
      classRosterRoutes(coordinator, {
        [daySessions]: () =>
          jsonResponse([
            other,
            {
              ...session,
              ...(cancelled ? { cancellation: { reason: null, affectedBookings: 6 } } : {}),
            },
          ]),
        "/api/v1/sessions/session-1": () => jsonResponse(sessionDetail),
        "/api/v1/sessions/session-2": () => jsonResponse({ ...sessionDetail, id: "session-2" }),
        [rosterPath]: () => jsonResponse(roster),
        [rosterPath.replace("session-1", "session-2")]: () => jsonResponse(roster),
        "POST /api/v1/administrator/sessions/session-1/cancel": () => {
          cancelled = true;
          return jsonResponse({ affectedBookings: 6, unreachedClients: [] }, 201);
        },
      }),
    );
    await render(<App runtime={createStaffRuntime(fetcher, "coordinator")} />);
    await fireEvent.press(await screen.findByTestId("tab-schedule"));
    await fireEvent.press(await screen.findByTestId("schedule-session-session-1"));
    await askToCancel();
    await confirm();
    await fireEvent.press(screen.getByRole("button", { name: "Listo" }));
    await waitFor(() => expect(screen.queryByText("Clase cancelada")).toBeNull());
    await settle();

    expect(screen.queryByLabelText("Cargando la clase")).toBeNull();
    expect(screen.getByTestId("schedule-session-session-2")).toHaveStyle({
      backgroundColor: "#93615D",
    });
    expect(screen.getByRole("button", { name: "Cancelar esta clase" })).toBeOnTheScreen();
  });

  it("returns to Horario without the class on a tablet", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    await openSchedule();
    await askToCancel();
    await confirm();

    await fireEvent.press(screen.getByRole("button", { name: "Listo" }));
    await waitFor(() => expect(screen.queryByText("Clase cancelada")).toBeNull());
    await settle();

    expect(screen.queryByText(failed)).toBeNull();
    expect(screen.queryByTestId("class-roster-panel")).toBeNull();
    expect(screen.queryByLabelText("Cargando la clase")).toBeNull();
    expect(screen.getByTestId("schedule-actions")).toBeOnTheScreen();
  });
});
