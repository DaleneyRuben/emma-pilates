import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import {
  assistant,
  expiredOverview,
  lucia,
  overview,
  sessionDetail,
  subscription,
} from "../assistant/assistant-fixtures";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import { sessionRoster } from "../test-support/usability-fixtures";
import {
  classRosterRoutes,
  coordinator,
  fabiola,
  fullDetail,
  mariana,
  rosterPath,
} from "./class-roster-fixtures";

jest.setTimeout(20_000);

type Route = (init?: RequestInit) => Response;

const mamani = { ...lucia, id: "client-mamani", name: "Lucía Mamani" };

async function openClass(
  role: "assistant" | "coordinator",
  profile: unknown,
  extra: Record<string, Route> = {},
) {
  const fetcher = routeFetcher(
    classRosterRoutes(profile, {
      "/api/v1/assistant/clients?query=luc": () => jsonResponse([lucia, mamani]),
      "/api/v1/assistant/clients/client-mamani": () =>
        jsonResponse({ ...expiredOverview, client: mamani }),
      ...extra,
    }),
  );
  const screen = await render(<App runtime={createStaffRuntime(fetcher, role)} />);
  await fireEvent.press(await screen.findByTestId("tab-schedule", {}, { timeout: 10_000 }));
  await fireEvent.press(await screen.findByTestId("schedule-session-session-1"));
  await waitFor(() => expect(screen.getByText("Mariana Peña")).toBeOnTheScreen());
  return { fetcher, screen };
}

async function search(screen: Awaited<ReturnType<typeof openClass>>["screen"], action: string) {
  await fireEvent.press(screen.getByRole("button", { name: action }));
  const sheet = within(await screen.findByTestId("add-client-sheet"));
  await fireEvent.changeText(sheet.getByLabelText("Buscar por nombre, teléfono o correo"), "luc");
  await waitFor(() => expect(sheet.getByText("5 clases disponibles")).toBeOnTheScreen());
  return sheet;
}

describe("Clase: «Agregar una clienta» (E-H12b–d)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("reads her classes left with her name", async () => {
    const { screen } = await openClass("assistant", assistant);
    const sheet = await search(screen, "Agregar una clienta");

    expect(
      sheet.getByRole("button", { name: "Lucía Fernández, 5 clases disponibles" }),
    ).toBeOnTheScreen();
  });

  // Audit 2-129, 4-11: the reason, never «Inténtalo de nuevo» when it cannot work.
  it("says her plan is paused, and until when", async () => {
    const { screen } = await openClass("assistant", assistant, {
      "POST /api/v1/sessions/session-1/bookings": () =>
        jsonResponse(
          {
            code: "booking_during_freeze",
            detail: "Booking is during a Freeze until 2026-12-20",
            status: 409,
          },
          409,
        ),
    });
    const sheet = await search(screen, "Agregar una clienta");
    await fireEvent.press(sheet.getByRole("button", { name: /Lucía Fernández/ }));
    await fireEvent.press(await screen.findByTestId("add-client-confirm-action"));

    expect(
      await within(screen.getByTestId("add-client-confirm")).findByText(
        "Su plan está en pausa hasta el dom 20 dic.",
      ),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/Inténtalo de nuevo/)).toBeNull();
  });

  // Audit 2-129, 4-11: a transfer that did not arrive holds her Plan.
  it("says her payment must be regularized", async () => {
    const { screen } = await openClass("assistant", assistant, {
      "POST /api/v1/sessions/session-1/bookings": () =>
        jsonResponse({ code: "subscription_paused", status: 409 }, 409),
    });
    const sheet = await search(screen, "Agregar una clienta");
    await fireEvent.press(sheet.getByRole("button", { name: /Lucía Fernández/ }));
    await fireEvent.press(await screen.findByTestId("add-client-confirm-action"));

    expect(
      await within(screen.getByTestId("add-client-confirm")).findByText(
        "Falta regularizar su pago.",
      ),
    ).toBeOnTheScreen();
  });

  // booking CONTEXT.md, Guest Pass: a retry cannot change either answer.
  it.each([
    ["guest_pass_last_place", "Una clase de invitada no puede tomar el último lugar."],
    ["guest_pass_already_used", "Ya usó su clase de invitada."],
  ])("gives the reason a guest is refused: %s", async (code, reason) => {
    const { screen } = await openClass("assistant", assistant, {
      "POST /api/v1/sessions/session-1/bookings": () => jsonResponse({ code, status: 409 }, 409),
    });
    const sheet = await search(screen, "Agregar una clienta");
    await fireEvent.press(sheet.getByRole("button", { name: /Lucía Fernández/ }));
    await fireEvent.press(await screen.findByTestId("add-client-confirm-action"));

    expect(
      await within(screen.getByTestId("add-client-confirm")).findByText(reason),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/Inténtalo de nuevo/)).toBeNull();
  });

  // booking CONTEXT.md, Waitlist: joining does not require allowance to remain.
  describe("on a full class, a Client with no classes left", () => {
    const find = async (full: boolean) => {
      const joined = jest.fn();
      const { screen } = await openClass("assistant", assistant, {
        "/api/v1/sessions/session-1": () => jsonResponse(full ? fullDetail : sessionDetail),
        "/api/v1/assistant/clients/client-lucia": () =>
          jsonResponse({
            ...overview,
            subscription: {
              status: "active",
              subscription: { ...subscription, remainingClassAllowance: 0 },
            },
          }),
        "POST /api/v1/sessions/session-1/waitlist-entries": () => {
          joined();
          return jsonResponse({ id: "entry-1" }, 201);
        },
      });
      await fireEvent.press(
        screen.getByRole("button", {
          name: full ? "Anotar en lista de espera" : "Agregar una clienta",
        }),
      );
      const sheet = within(await screen.findByTestId("add-client-sheet"));
      await fireEvent.changeText(
        sheet.getByLabelText("Buscar por nombre, teléfono o correo"),
        "luc",
      );
      await sheet.findByText("0 clases disponibles");
      return { joined, row: sheet.queryByRole("button", { name: /Lucía Fernández/ }), screen };
    };

    it("joins the waitlist with her plan current", async () => {
      const { joined, row, screen } = await find(true);
      await fireEvent.press(row!);
      await fireEvent.press(await screen.findByTestId("add-client-confirm-action"));
      await waitFor(() => expect(joined).toHaveBeenCalledTimes(1));
    });

    it("cannot be chosen for a class with places", async () => {
      const { row } = await find(false);
      expect(row).toBeNull();
    });
  });

  it("asks for the waitlist when the class filled meanwhile", async () => {
    let filled = false;
    const { screen } = await openClass("assistant", assistant, {
      "/api/v1/sessions/session-1": () => jsonResponse(filled ? fullDetail : sessionDetail),
      "POST /api/v1/sessions/session-1/bookings": () => {
        filled = true;
        return jsonResponse({ code: "session_full", status: 409 }, 409);
      },
    });
    const sheet = await search(screen, "Agregar una clienta");
    await fireEvent.press(sheet.getByRole("button", { name: /Lucía Fernández/ }));
    await fireEvent.press(await screen.findByTestId("add-client-confirm-action"));

    const confirm = within(screen.getByTestId("add-client-confirm"));
    expect(
      await confirm.findByText("¿Anotar a Lucía Fernández en la lista de espera?"),
    ).toBeOnTheScreen();
    expect(confirm.queryByText(/Inténtalo de nuevo/)).toBeNull();
  });

  it("says the booking failed when the class it found full has a place again", async () => {
    const { screen } = await openClass("assistant", assistant, {
      "/api/v1/sessions/session-1": () => jsonResponse(sessionDetail),
      "POST /api/v1/sessions/session-1/bookings": () =>
        jsonResponse({ code: "session_full", status: 409 }, 409),
    });
    const sheet = await search(screen, "Agregar una clienta");
    await fireEvent.press(sheet.getByRole("button", { name: /Lucía Fernández/ }));
    await fireEvent.press(await screen.findByTestId("add-client-confirm-action"));

    const confirm = within(screen.getByTestId("add-client-confirm"));
    expect(await confirm.findByText(/Inténtalo de nuevo/)).toBeOnTheScreen();
  });

  // Audit 2-128: she has a Plan, only used up; a file that did not load is neither.
  it("tells a used-up Plan and a file that did not load from having no Plan", async () => {
    let fail = true;
    const usedUp = {
      ...expiredOverview,
      client: mamani,
      subscription: {
        ...expiredOverview.subscription,
        status: "active",
        subscription: {
          ...expiredOverview.subscription.subscription,
          extraClasses: 0,
          remainingClassAllowance: 0,
        },
      },
    };
    const { screen } = await openClass("assistant", assistant, {
      "/api/v1/assistant/clients/client-mamani": () =>
        fail ? jsonResponse({ code: "internal", status: 500 }, 500) : jsonResponse(usedUp),
    });
    const sheet = await search(screen, "Agregar una clienta");

    expect(await sheet.findByText("No pudimos cargar a la clienta.")).toBeOnTheScreen();
    expect(sheet.getByText("Reintentar")).toBeOnTheScreen();
    expect(
      sheet.getByRole("button", { name: /No pudimos cargar a la clienta\. Reintentar$/ }),
    ).toBeOnTheScreen();
    fail = false;
    await fireEvent.press(sheet.getByTestId("add-client-result-client-mamani"));

    expect(await sheet.findByText("0 clases disponibles")).toBeOnTheScreen();
    expect(sheet.queryByText("Sin plan activo")).toBeNull();
  });

  it("finds a Client with her classes left and books her after asking", async () => {
    const book = jest.fn(() => jsonResponse({ id: "booking-new" }, 201));
    const { screen } = await openClass("assistant", assistant, {
      "POST /api/v1/sessions/session-1/bookings": book,
    });

    const sheet = await search(screen, "Agregar una clienta");
    expect(sheet.getByText("Agregar una clienta")).toBeOnTheScreen();
    expect(sheet.getByText(/^Reformer Pilates · hoy \d{2}:\d{2}$/)).toBeOnTheScreen();
    expect(sheet.getByText("Buscar clienta")).toBeOnTheScreen();
    // E-H12b: one with no Plan reads «Sin plan activo» and opens nothing.
    await waitFor(() => expect(sheet.getByText("Sin plan activo")).toBeOnTheScreen());
    expect(sheet.queryByRole("button", { name: /Lucía Mamani/ })).toBeNull();

    await fireEvent.press(sheet.getByRole("button", { name: /Lucía Fernández/ }));

    const confirm = within(await screen.findByTestId("add-client-confirm"));
    expect(
      confirm.getByText(/^¿Reservar a Lucía Fernández en Reformer Pilates, hoy \d{2}:\d{2}\?$/),
    ).toBeOnTheScreen();
    await fireEvent.press(confirm.getByRole("button", { name: "Sí, reservar a Lucía" }));

    await waitFor(() => expect(book).toHaveBeenCalledTimes(1));
    const [init] = book.mock.calls[0] as unknown as [RequestInit];
    expect(JSON.parse(String(init.body))).toEqual({ clientId: "client-lucia" });
    expect(await screen.findByText("Reserva confirmada")).toBeOnTheScreen();
    expect(screen.queryByTestId("add-client-confirm")).toBeNull();
  });

  it("says why the server refused the booking and keeps the question open", async () => {
    const { screen } = await openClass("coordinator", coordinator, {
      "POST /api/v1/sessions/session-1/bookings": () =>
        jsonResponse({ code: "active_booking_exists", status: 409 }, 409),
    });

    const sheet = await search(screen, "Agregar una clienta");
    await fireEvent.press(sheet.getByRole("button", { name: /Lucía Fernández/ }));
    const confirm = within(await screen.findByTestId("add-client-confirm"));
    await fireEvent.press(confirm.getByRole("button", { name: "Sí, reservar a Lucía" }));

    expect(await confirm.findByText("Ya tiene esta clase reservada.")).toBeOnTheScreen();
  });

  it("puts her on the waitlist of a full class, with her place", async () => {
    const join = jest.fn(() => jsonResponse({ id: "waitlist-new" }, 201));
    const { screen } = await openClass("assistant", assistant, {
      "/api/v1/sessions/session-1": () => jsonResponse(fullDetail),
      [rosterPath]: () => jsonResponse(sessionRoster([mariana], { waitlist: [fabiola] })),
      "POST /api/v1/sessions/session-1/waitlist-entries": join,
    });

    const sheet = await search(screen, "Anotar en lista de espera");
    await fireEvent.press(sheet.getByRole("button", { name: /Lucía Fernández/ }));

    const confirm = within(await screen.findByTestId("add-client-confirm"));
    expect(confirm.getByText("¿Anotar a Lucía Fernández en la lista de espera?")).toBeOnTheScreen();
    expect(confirm.getByText("Queda 2.ª en la lista.")).toBeOnTheScreen();
    await fireEvent.press(confirm.getByRole("button", { name: "Sí, anotar en lista de espera" }));

    await waitFor(() => expect(join).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.queryByTestId("add-client-confirm")).toBeNull());
  });

  it("goes back to the search from the question's X", async () => {
    const { screen } = await openClass("assistant", assistant);

    const sheet = await search(screen, "Agregar una clienta");
    await fireEvent.press(sheet.getByRole("button", { name: /Lucía Fernández/ }));
    const confirm = within(await screen.findByTestId("add-client-confirm"));
    await fireEvent.press(confirm.getByRole("button", { name: "Cerrar" }));

    expect(await screen.findByTestId("add-client-sheet")).toBeOnTheScreen();
  });

  // Follow-up 379: 8 of 21 results looked like all of them.
  it("fades the sheet's end while more results wait below", async () => {
    const { screen } = await openClass("assistant", assistant);
    await search(screen, "Agregar una clienta");
    const scroll = screen.getByTestId("add-client-sheet-scroll");
    await fireEvent(scroll, "layout", {
      nativeEvent: { layout: { height: 500, width: 358, x: 16, y: 40 } },
    });
    await fireEvent(scroll, "contentSizeChange", 358, 500);
    expect(screen.queryByTestId("foot-fade")).toBeNull();

    await fireEvent(scroll, "contentSizeChange", 358, 1300);
    expect(screen.getByTestId("foot-fade")).toHaveProp("pointerEvents", "none");
  });
});
