import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import { jsonResponse, routeFetcher } from "../test-support";
import { block, openAvailability, pickTime, routes } from "./nutritionist-test-support";

jest.setTimeout(30_000);

// Redesign N05T, N07T (decision 7): the availability list and the block form side by side on a tablet.
describe("Nutritionist availability on a tablet", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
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
    // Audit E10 (N05T, rule 32): the whole chosen row is filled rosa profundo.
    const chosen = screen.getByRole("button", { name: "Editar horario Lunes, 9:00 – 13:00" });
    expect(chosen).toHaveStyle({ backgroundColor: "#93615D", borderRadius: 16 });
    expect(within(chosen).getByLabelText("9:00 – 13:00")).toHaveStyle({ color: "#FFFDFA" });
    const panel = within(screen.getByTestId("availability-form-panel"));
    expect(panel.getByRole("header", { name: "Editar horario" })).toBeOnTheScreen();
    // Audit SF-09 (N05T): the shared 377 pt list with its hairline, the header
    // in the list column, and the panel's title in `titulo-pagina` (Lora 30).
    expect(screen.getByTestId("availability-split-list")).toHaveStyle({
      borderRightWidth: 1,
      width: 377,
    });
    expect(
      within(screen.getByTestId("availability-split-list")).getByText("Mi disponibilidad"),
    ).toBeOnTheScreen();
    expect(screen.getByTestId("availability-split-detail")).toContainElement(
      screen.getByTestId("availability-form-panel"),
    );
    expect(panel.getByRole("header", { name: "Editar horario" })).toHaveStyle({
      fontFamily: "Oranienbaum_400Regular",
      fontSize: 34,
    });
    expect(panel.queryByRole("button", { name: /^Volver/ })).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Nuevo horario" }));
    expect(
      within(screen.getByTestId("availability-form-panel")).getByRole("header", {
        name: "Nuevo horario",
      }),
    ).toBeOnTheScreen();
  });

  // N07T with nothing published: the empty card beside the new form; saving
  // puts the block in the list and starts a fresh form, never a pushed screen.
  it("publishes the first block beside the list on a tablet", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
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

    await waitFor(() => expect(screen.getByTestId("availability-split")).toBeOnTheScreen());
    expect(screen.getByText("Aún no publicaste horarios")).toBeOnTheScreen();
    const panel = () => within(screen.getByTestId("availability-form-panel"));
    expect(panel().getByRole("header", { name: "Nuevo horario" })).toBeOnTheScreen();
    await fireEvent.press(panel().getByRole("button", { name: "Martes" }));
    await fireEvent.press(panel().getByRole("button", { name: "Hora de inicio: Elegir" }));
    await pickTime(screen, "10:00");
    await fireEvent.press(panel().getByRole("button", { name: "Hora de fin: Elegir" }));
    await pickTime(screen, "12:15");
    await fireEvent.press(panel().getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(screen.getByLabelText("Editar horario Martes, 10:00 – 12:15")).toBeOnTheScreen(),
    );
    expect(screen.getByTestId("availability-split")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: /^Volver/ })).toBeNull();
  });

  it("clears a half-filled new form when «Nuevo horario» is pressed again", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const fetcher = routeFetcher(
      routes({ "/api/v1/nutritionist/availability-blocks": () => jsonResponse([block()]) }),
    );
    const screen = await openAvailability(fetcher);
    await waitFor(() => expect(screen.getByTestId("availability-split")).toBeOnTheScreen());

    await fireEvent.press(screen.getByRole("button", { name: "Nuevo horario" }));
    const panel = () => within(screen.getByTestId("availability-form-panel"));
    await fireEvent.press(panel().getByRole("button", { name: "Martes" }));
    expect(panel().getByRole("button", { name: "Martes" })).toHaveProp("accessibilityState", {
      selected: true,
    });
    await fireEvent.press(screen.getByRole("button", { name: "Nuevo horario" }));
    expect(
      panel().getByRole("button", { name: "Martes" }).props.accessibilityState?.selected,
    ).not.toBe(true);
  });
});
