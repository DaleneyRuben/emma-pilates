import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import { jsonResponse, routeFetcher } from "../test-support";
import {
  block,
  centro,
  entry,
  inDays,
  openApp,
  openAvailability,
  page,
  pickTime,
  profile,
  routes,
  today,
  urubo,
} from "./nutritionist-test-support";

const todayHeading = () => {
  const label = new Intl.DateTimeFormat("es-BO", {
    day: "numeric",
    month: "long",
    timeZone: "America/La_Paz",
    weekday: "long",
  })
    .format(new Date())
    .replace(",", "");
  return label.charAt(0).toUpperCase() + label.slice(1);
};

jest.setTimeout(30_000);

describe("Nutritionist agenda and availability", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("leads with the next Evaluation and cancels a selected one after confirming", async () => {
    let cancelled = false;
    const fetcher = routeFetcher(
      routes({
        "/api/v1/nutritionist/evaluations": () =>
          jsonResponse(
            page([
              ...(cancelled
                ? []
                : [entry("evaluation-1", today, "23:00", "Valeria Áñez", "first")]),
              entry("evaluation-2", inDays(1), "09:45", "Lucía Justiniano", "follow_up"),
            ]),
          ),
        "DELETE /api/v1/nutritionist/evaluations/evaluation-1": () => {
          cancelled = true;
          return new Response(null, { status: 204 });
        },
      }),
    );
    const screen = await openApp(fetcher);

    await waitFor(() => {
      expect(screen.getByText("Valeria Áñez")).toBeOnTheScreen();
    });
    expect(screen.getByText("Hola, Gabriela")).toBeOnTheScreen();
    // E5 B: the next one in the block, the rest under «Después».
    expect(screen.getByText("Hoy · 23:00")).toBeOnTheScreen();
    expect(screen.getByText("Primera evaluación · 45 min")).toBeOnTheScreen();
    expect(screen.getByText("Después")).toBeOnTheScreen();
    expect(screen.getByText("Mañana · Seguimiento")).toBeOnTheScreen();
    expect(screen.getByText("Nutricionista · " + todayHeading())).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId("cancel-evaluation-evaluation-1"));
    const sheet = within(screen.getByTestId("cancel-evaluation-sheet"));
    expect(sheet.getByText(/ · Valeria Áñez$/)).toBeOnTheScreen();
    expect(sheet.getByText("Le avisamos y el horario queda libre")).toBeOnTheScreen();
    await fireEvent.press(sheet.getByRole("button", { name: "Sí, cancelar evaluación" }));

    await waitFor(() => {
      expect(screen.getByText("Evaluación cancelada")).toBeOnTheScreen();
    });
    expect(screen.queryByText("Valeria Áñez")).toBeNull();
    expect(fetcher).toHaveBeenCalledWith(
      "/api/v1/nutritionist/evaluations/evaluation-1",
      expect.objectContaining({ method: "DELETE" }),
    );
  });

  it("shows the calm empty agenda", async () => {
    const screen = await openApp(routeFetcher(routes()));

    await waitFor(() => {
      expect(screen.getByText("No tienes evaluaciones")).toBeOnTheScreen();
    });
    expect(
      screen.getByText("Revisa tu disponibilidad para que las clientas puedan reservar."),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Ver mi disponibilidad" }));
    await waitFor(() =>
      expect(screen.getAllByRole("button", { name: "Nuevo horario" })[0]).toBeOnTheScreen(),
    );
  });

  it("lists blocks from Monday to Sunday with their turnos and future start dates", async () => {
    const fetcher = routeFetcher(
      routes({
        "/api/v1/nutritionist/availability-blocks": () =>
          jsonResponse([
            block({
              id: "block-saturday",
              weekday: 6,
              endsAtLocal: "12:00",
              slotsPerWeek: 4,
              upcomingBookedCount: 0,
            }),
            block(),
            block({
              id: "block-thursday",
              weekday: 4,
              startsAtLocal: "15:00",
              endsAtLocal: "18:00",
              effectiveFrom: "2099-10-01",
              slotsPerWeek: 4,
              upcomingBookedCount: 1,
            }),
          ]),
      }),
    );
    const screen = await openAvailability(fetcher);

    await waitFor(() => {
      expect(screen.getByText("Horarios semanales · 3 horarios")).toBeOnTheScreen();
    });
    const cards = screen.getAllByRole("button", { name: /^Editar horario/ });
    expect(cards.map((card) => card.props.accessibilityLabel)).toEqual([
      "Editar horario Lunes, 9:00 – 13:00",
      "Editar horario Jueves, 15:00 – 18:00",
      "Editar horario Sábado, 9:00 – 12:00",
    ]);
    expect(screen.getByText("5 turnos · 2 con reserva")).toBeOnTheScreen();
    expect(screen.getByText("4 turnos · 1 con reserva")).toBeOnTheScreen();
    expect(screen.getByText("4 turnos · sin reservas")).toBeOnTheScreen();
    expect(screen.getByText("Desde el jue 1 oct")).toBeOnTheScreen();
    // v2 S16: a tab root with the fixed «Nuevo horario» under the rows.
    expect(
      screen.getByText("Las clientas eligen turnos de 45 min dentro de estos rangos."),
    ).toBeOnTheScreen();
    expect(screen.getByText("Lun")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: /^Volver/ })).toBeNull();
    expect(screen.getAllByRole("button", { name: "Nuevo horario" })).toHaveLength(1);
    // Redesign E-N05 (rule 27): «Nuevo horario» ends the list, inside the scroll.
    expect(
      within(screen.getByTestId("availability-list")).getByRole("button", {
        name: "Nuevo horario",
      }),
    ).toBeOnTheScreen();
  });

  // Redesign N05T, N07T (decision 7): on a tablet the chosen block's form
  // stands beside the list, and «Nuevo horario» opens an empty one there.
  it("puts the chosen block's form beside the list on a tablet", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const fetcher = routeFetcher(
      routes({
        "/api/v1/nutritionist/availability-blocks": () =>
          jsonResponse([block(), block({ id: "block-thursday", weekday: 4 })]),
      }),
    );
    const screen = await openAvailability(fetcher);

    await waitFor(() => expect(screen.getByTestId("availability-split")).toBeOnTheScreen());
    expect(screen.getByRole("button", { name: "Editar horario Lunes, 9:00 – 13:00" })).toHaveProp(
      "accessibilityState",
      { selected: true },
    );
    const panel = within(screen.getByTestId("availability-form-panel"));
    expect(panel.getByRole("header", { name: "Editar horario" })).toBeOnTheScreen();
    expect(panel.queryByRole("button", { name: /^Volver/ })).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Nuevo horario" }));
    expect(
      within(screen.getByTestId("availability-form-panel")).getByRole("header", {
        name: "Nuevo horario",
      }),
    ).toBeOnTheScreen();
    jest.restoreAllMocks();
  });

  it("shows the empty availability state", async () => {
    const screen = await openAvailability(routeFetcher(routes()));

    await waitFor(() => {
      expect(screen.getByText("Aún no publicaste horarios")).toBeOnTheScreen();
    });
    expect(
      screen.getByText("Publica un rango y las clientas podrán reservar su evaluación."),
    ).toBeOnTheScreen();
  });

  it("publishes a new block from today at the only Branch", async () => {
    let created = false;
    const fetcher = routeFetcher(
      routes({
        "/api/v1/nutritionist/availability-blocks": () =>
          jsonResponse(
            created ? [block({ weekday: 2, startsAtLocal: "10:00", endsAtLocal: "12:15" })] : [],
          ),
        "POST /api/v1/nutritionist/availability-blocks": () => {
          created = true;
          return jsonResponse(
            block({ weekday: 2, startsAtLocal: "10:00", endsAtLocal: "12:15" }),
            201,
          );
        },
      }),
    );
    const screen = await openAvailability(fetcher);
    await fireEvent.press(screen.getAllByRole("button", { name: "Nuevo horario" })[0]!);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Martes" })).toBeOnTheScreen();
    });
    expect(screen.queryByRole("button", { name: "Sucursal Centro" })).toBeNull();
    expect(screen.getByRole("button", { name: "Guardar" })).toBeDisabled();
    await fireEvent.press(screen.getByRole("button", { name: "Martes" }));
    await fireEvent.press(screen.getByRole("button", { name: "Hora de inicio: Elegir" }));
    await pickTime(screen, "10:00");
    await fireEvent.press(screen.getByRole("button", { name: "Hora de fin: Elegir" }));
    await pickTime(screen, "12:15");
    expect(screen.getByText("3 turnos de 45 min")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => {
      expect(screen.getByLabelText("Editar horario Martes, 10:00 – 12:15")).toBeOnTheScreen();
    });
    expect(fetcher).toHaveBeenCalledWith(
      "/api/v1/nutritionist/availability-blocks",
      expect.objectContaining({
        body: JSON.stringify({
          branchId: centro.id,
          weekday: 2,
          startsAtLocal: "10:00",
          endsAtLocal: "12:15",
          effectiveFrom: today,
        }),
        headers: expect.objectContaining({ "idempotency-key": expect.any(String) }),
        method: "POST",
      }),
    );
  });

  it("asks for the Branch when the Nutritionist works at more than one", async () => {
    const fetcher = routeFetcher(
      routes({
        "/api/v1/staff-members/current": () => jsonResponse(profile([centro, urubo])),
        "POST /api/v1/nutritionist/availability-blocks": () =>
          jsonResponse({ code: "availability_block_overlap", status: 409 }, 409),
      }),
    );
    const screen = await openAvailability(fetcher);
    await fireEvent.press(screen.getAllByRole("button", { name: "Nuevo horario" })[0]!);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Sucursal Urubó" })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: "Lunes" }));
    await fireEvent.press(screen.getByRole("button", { name: "Hora de inicio: Elegir" }));
    await pickTime(screen, "10:00");
    await fireEvent.press(screen.getByRole("button", { name: "Hora de fin: Elegir" }));
    await pickTime(screen, "11:00");
    expect(screen.getByRole("button", { name: "Guardar" })).toBeDisabled();
    await fireEvent.press(screen.getByRole("button", { name: "Sucursal Urubó" }));
    await fireEvent.press(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => {
      expect(screen.getByText("Se superpone con otro de tus horarios.")).toBeOnTheScreen();
    });
    expect(fetcher).toHaveBeenCalledWith(
      "/api/v1/nutritionist/availability-blocks",
      expect.objectContaining({
        body: expect.stringContaining(`"branchId":"${urubo.id}"`),
      }),
    );
  });

  it("replaces a block with booked Evaluations after confirming they stay", async () => {
    const fetcher = routeFetcher(
      routes({
        "/api/v1/nutritionist/availability-blocks": () => jsonResponse([block()]),
        "POST /api/v1/nutritionist/availability-blocks/block-monday/replacement": () =>
          jsonResponse(
            {
              ended: block({ effectiveUntil: today }),
              replacement: block({ id: "block-new", endsAtLocal: "12:00" }),
              withdrawnSlots: 3,
              keptEvaluations: 2,
            },
            201,
          ),
      }),
    );
    const screen = await openAvailability(fetcher);
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Editar horario Lunes, 9:00 – 13:00" }),
      ).toBeOnTheScreen();
    });
    await fireEvent.press(
      screen.getByRole("button", { name: "Editar horario Lunes, 9:00 – 13:00" }),
    );

    await waitFor(() => {
      expect(screen.getByText("Aplicar cambios desde")).toBeOnTheScreen();
    });
    expect(screen.getByText("5 turnos de 45 min · 2 ya tienen reserva")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Hora de fin: 13:00" }));
    await pickTime(screen, "12:00");
    await fireEvent.press(screen.getByRole("button", { name: "Guardar" }));

    const sheet = within(screen.getByTestId("block-change-sheet"));
    expect(sheet.getByText("¿Aplicar el cambio?")).toBeOnTheScreen();
    expect(sheet.getByText("Las 2 evaluaciones ya reservadas se mantienen.")).toBeOnTheScreen();
    await fireEvent.press(sheet.getByRole("button", { name: "Aplicar cambio" }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Nuevo horario" })).toBeOnTheScreen();
    });
    expect(fetcher).toHaveBeenCalledWith(
      "/api/v1/nutritionist/availability-blocks/block-monday/replacement",
      expect.objectContaining({
        body: JSON.stringify({
          branchId: centro.id,
          weekday: 1,
          startsAtLocal: "09:00",
          endsAtLocal: "12:00",
          effectiveFrom: today,
        }),
        method: "POST",
      }),
    );
  });

  it("removes a block from the chosen date after confirming", async () => {
    const fetcher = routeFetcher(
      routes({
        "/api/v1/nutritionist/availability-blocks": () => jsonResponse([block()]),
        "POST /api/v1/nutritionist/availability-blocks/block-monday/end": () =>
          jsonResponse({
            block: block({ effectiveUntil: today }),
            withdrawnSlots: 3,
            keptEvaluations: 2,
          }),
      }),
    );
    const screen = await openAvailability(fetcher);
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Editar horario Lunes, 9:00 – 13:00" }),
      ).toBeOnTheScreen();
    });
    await fireEvent.press(
      screen.getByRole("button", { name: "Editar horario Lunes, 9:00 – 13:00" }),
    );
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Eliminar horario" })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: "Eliminar horario" }));

    const sheet = within(screen.getByTestId("block-change-sheet"));
    expect(sheet.getByText("¿Quitar este horario?")).toBeOnTheScreen();
    await fireEvent.press(sheet.getByRole("button", { name: "Quitar horario" }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Nuevo horario" })).toBeOnTheScreen();
    });
    expect(fetcher).toHaveBeenCalledWith(
      "/api/v1/nutritionist/availability-blocks/block-monday/end",
      expect.objectContaining({
        body: JSON.stringify({ effectiveFrom: today }),
        method: "POST",
      }),
    );
  });
});
