import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { formatListDate } from "@pilates/api-contracts";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import { jsonResponse, routeFetcher } from "../test-support";
import { congress, dayOff, daysOffList, pickCalendarDay } from "./days-off-fixtures";
import { block, entry, inDays, openAvailability, page, routes } from "./nutritionist-test-support";

jest.setTimeout(30_000);

const daysOffPath = "/api/v1/nutritionist/days-off";

const listRoutes = (items: unknown[], overrides: Parameters<typeof routes>[0] = {}) =>
  routes({
    "/api/v1/nutritionist/availability-blocks": () => jsonResponse([block()]),
    [daysOffPath]: () => jsonResponse(daysOffList(items)),
    ...overrides,
  });

type Screen = Awaited<ReturnType<typeof openAvailability>>;

async function fillRequest(screen: Screen, from: string, until: string, reason: string) {
  await fireEvent.press(screen.getByRole("button", { name: "Desde: Elegir" }));
  await pickCalendarDay(screen, from);
  if (until !== from) {
    await fireEvent.press(screen.getByRole("button", { name: `Hasta: ${formatListDate(from)}` }));
    await pickCalendarDay(screen, until);
  }
  await fireEvent.changeText(screen.getByLabelText("Motivo"), reason);
}

async function openRequest(screen: Screen) {
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Pedir días libres" })).toBeOnTheScreen(),
  );
  await fireEvent.press(screen.getByRole("button", { name: "Pedir días libres" }));
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Desde: Elegir" })).toBeOnTheScreen(),
  );
}

// Redesign E-N05, N11–N11d (staff usability 2.3): «Días libres» under the weekly blocks.
describe("Nutritionist days off", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("lists her days off with their state under the blocks (E-N05)", async () => {
    const screen = await openAvailability(routeFetcher(listRoutes([dayOff(), congress()])));

    await waitFor(() => expect(screen.getByText("lun 14 – mié 16 dic")).toBeOnTheScreen());
    expect(screen.getByRole("header", { name: "Días libres" })).toBeOnTheScreen();
    expect(screen.getByText("Viaje · sin evaluaciones")).toBeOnTheScreen();
    expect(screen.getByText("Aprobado")).toBeOnTheScreen();
    expect(screen.getByText("lun 21 dic")).toBeOnTheScreen();
    expect(screen.getByText("Congreso")).toBeOnTheScreen();
    expect(screen.getByText("Pendiente")).toBeOnTheScreen();
    // OQ-12 (a): no way to withdraw a pending request from the row.
    expect(screen.queryByRole("button", { name: /lun 21 dic/ })).toBeNull();
    // E-N05: the branch first, «reservados», and no SoftNote about 45-minute turnos.
    expect(screen.getByText("Centro · 5 turnos · 2 reservados")).toBeOnTheScreen();
    expect(screen.queryByText(/Las clientas eligen turnos/)).toBeNull();
  });

  it("shows the rejection reason over the list (E-N11d)", async () => {
    const rejected = congress({
      state: "rejected",
      rejectionReason: "¿Puedes el martes?",
      decidedAt: "2099-12-02T12:00:00.000Z",
    });
    const screen = await openAvailability(routeFetcher(listRoutes([dayOff(), rejected])));

    await waitFor(() =>
      expect(screen.getByText("Motivo del rechazo: «¿Puedes el martes?»")).toBeOnTheScreen(),
    );
    expect(screen.getByText("Rechazado")).toBeOnTheScreen();
  });

  it("takes days without evaluations at once (E-N11, N11c)", async () => {
    let requested = false;
    const from = inDays(3);
    const until = inDays(5);
    const fetcher = routeFetcher(
      listRoutes([], {
        [daysOffPath]: () =>
          jsonResponse(
            daysOffList(
              requested ? [dayOff({ startsOn: from, endsOn: until, reason: "Viaje" })] : [],
            ),
          ),
        [`POST ${daysOffPath}`]: () => {
          requested = true;
          return jsonResponse(dayOff({ startsOn: from, endsOn: until }), 201);
        },
      }),
    );
    const screen = await openAvailability(fetcher);
    await openRequest(screen);

    expect(screen.getByText("Lo ve administración. Las clientas no lo ven.")).toBeOnTheScreen();
    await fillRequest(screen, from, until, "Viaje");
    await waitFor(() =>
      expect(screen.getByText("No tienes evaluaciones en esos días.")).toBeOnTheScreen(),
    );
    expect(screen.getByText("Se aplican al instante.")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Pedir días libres" }));

    await waitFor(() => expect(screen.getByText("Viaje · sin evaluaciones")).toBeOnTheScreen());
    expect(screen.queryByText("Pedido enviado")).toBeNull();
    expect(fetcher).toHaveBeenCalledWith(
      daysOffPath,
      expect.objectContaining({
        body: JSON.stringify({ startsOn: from, endsOn: until, reason: "Viaje" }),
        method: "POST",
      }),
    );
  });

  it("sends days with booked evaluations to administration (E-N11a, N11b)", async () => {
    const day = inDays(4);
    const fetcher = routeFetcher(
      listRoutes([], {
        "/api/v1/nutritionist/evaluations": () =>
          jsonResponse(
            page([
              entry("evaluation-sofia", day, "09:00", "Sofía Guzmán", "follow_up"),
              entry("evaluation-isabel", day, "10:30", "Isabel Arce", "first"),
              entry("evaluation-later", inDays(9), "10:30", "Lucía Paz", "first"),
            ]),
          ),
        [`POST ${daysOffPath}`]: () => jsonResponse(congress({ startsOn: day, endsOn: day }), 201),
      }),
    );
    const screen = await openAvailability(fetcher);
    await openRequest(screen);
    await fillRequest(screen, day, day, "Congreso");

    await waitFor(() =>
      expect(screen.getByText("Estas evaluaciones están reservadas")).toBeOnTheScreen(),
    );
    expect(screen.getByText("Sofía Guzmán")).toBeOnTheScreen();
    expect(screen.getByText(`${formatListDate(day)} · Seguimiento`)).toBeOnTheScreen();
    expect(screen.getByText(`${formatListDate(day)} · Primera evaluación`)).toBeOnTheScreen();
    expect(screen.queryByText("Lucía Paz")).toBeNull();
    expect(
      screen.getByText("Si lo aprueba, administración avisa a las clientas."),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Enviar pedido a administración" }));

    await waitFor(() => expect(screen.getByText("Pedido enviado")).toBeOnTheScreen());
    expect(screen.getByText("Te avisamos cuando administración responda.")).toBeOnTheScreen();
  });

  it("says why the request was refused", async () => {
    const day = inDays(2);
    const fetcher = routeFetcher(
      listRoutes([], {
        [`POST ${daysOffPath}`]: () => jsonResponse({ code: "day_off_overlaps", status: 409 }, 409),
      }),
    );
    const screen = await openAvailability(fetcher);
    await openRequest(screen);
    await fillRequest(screen, day, day, "Viaje");
    await fireEvent.press(screen.getByRole("button", { name: "Pedir días libres" }));

    await waitFor(() =>
      expect(screen.getByText("Ya pediste días libres en esas fechas.")).toBeOnTheScreen(),
    );
  });

  // Tester BUG3: the overlap belongs to the days she chose; other days clear it.
  it.each(["Desde", "Hasta"])("clears the overlap once she changes «%s»", async (box) => {
    const day = inDays(2);
    const other = inDays(3);
    const fetcher = routeFetcher(
      listRoutes([], {
        [`POST ${daysOffPath}`]: () => jsonResponse({ code: "day_off_overlaps", status: 409 }, 409),
      }),
    );
    const screen = await openAvailability(fetcher);
    await openRequest(screen);
    await fillRequest(screen, day, day, "Viaje");
    await fireEvent.press(screen.getByRole("button", { name: "Pedir días libres" }));
    await waitFor(() =>
      expect(screen.getByText("Ya pediste días libres en esas fechas.")).toBeOnTheScreen(),
    );

    await fireEvent.press(screen.getByRole("button", { name: `${box}: ${formatListDate(day)}` }));
    await pickCalendarDay(screen, other);

    expect(screen.queryByText("Ya pediste días libres en esas fechas.")).toBeNull();
  });

  it("offers «Pedir días libres» under the empty state (E-N06)", async () => {
    const screen = await openAvailability(
      routeFetcher(routes({ [daysOffPath]: () => jsonResponse(daysOffList([])) })),
    );

    await waitFor(() => expect(screen.getByText("Aún no publicaste horarios")).toBeOnTheScreen());
    expect(screen.queryByText(/Publica un rango/)).toBeNull();
    expect(screen.getByRole("button", { name: "Nuevo horario" })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Pedir días libres" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Desde: Elegir" })).toBeOnTheScreen(),
    );
  });

  // STB-043: the list of days off brings its own link.
  it("offers «Pedir días libres» once when days were already asked for (E-N06)", async () => {
    const screen = await openAvailability(
      routeFetcher(routes({ [daysOffPath]: () => jsonResponse(daysOffList([dayOff()])) })),
    );

    await waitFor(() => expect(screen.getByTestId("days-off-request")).toBeOnTheScreen());
    expect(screen.getByText("Aún no publicaste horarios")).toBeOnTheScreen();
    expect(screen.getAllByText("Pedir días libres")).toHaveLength(1);
  });

  it("opens the request beside the list on a tablet (E-N11T)", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const screen = await openAvailability(routeFetcher(listRoutes([dayOff()])));
    await waitFor(() => expect(screen.getByTestId("availability-split")).toBeOnTheScreen());

    await fireEvent.press(screen.getByRole("button", { name: "Pedir días libres" }));
    const panel = within(screen.getByTestId("availability-form-panel"));
    expect(panel.getByRole("header", { name: "Pedir días libres" })).toBeOnTheScreen();
    expect(panel.getByRole("button", { name: "Desde: Elegir" })).toBeOnTheScreen();
    // E-N11 (344u): a block of fields has no lines.
    expect(panel.getByTestId("days-off-days")).toHaveStyle({ paddingTop: 6 });
    expect(panel.getByTestId("days-off-days")).not.toHaveStyle({ borderTopWidth: 1 });
    expect(panel.queryByRole("button", { name: /^Volver|^Mi disponibilidad/ })).toBeNull();
  });
});
