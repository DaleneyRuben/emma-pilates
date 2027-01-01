import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { formatListDate } from "@pilates/api-contracts";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions, Linking } from "react-native";

import { jsonResponse, routeFetcher } from "../test-support";
import { entry, inDays, openApp, page, routes } from "./nutritionist-test-support";

jest.setTimeout(30_000);
jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);

const agendaOf = (items: unknown[]) =>
  routeFetcher(routes({ "/api/v1/nutritionist/evaluations": () => jsonResponse(page(items)) }));

// E5 B «Próxima cita grande» (owner 2026-11-19): the next appointment in a
// Palo de rosa block with WhatsApp, the rest under «Después» with their day.
describe("Nutritionist agenda: next appointment", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("puts the next appointment in the Palo de rosa block", async () => {
    // Jest's phone has type at 2, where the drawing leaves (R06).
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 390, height: 844, scale: 3, fontScale: 1 });
    const screen = await openApp(
      agendaOf([
        {
          ...entry("evaluation-1", inDays(1), "09:45", "Valeria Áñez", "first"),
          clientPhone: "+591 70011001",
          paymentConfirmed: true,
        },
        entry("evaluation-2", inDays(3), "11:15", "Lucía Justiniano", "follow_up"),
      ]),
    );

    const hero = within(await screen.findByTestId("next-appointment"));
    expect(screen.getByTestId("next-appointment")).toHaveStyle({ backgroundColor: "#DABDB8" });
    // Redesign E-N01: the cacao side drawing on the main card.
    expect(
      hero.getByTestId("next-appointment-figure", { includeHiddenElements: true }),
    ).toHaveStyle({ tintColor: "#6A4643" });
    expect(hero.getByText("Próxima cita")).toBeOnTheScreen();
    expect(hero.getByText("Mañana · 09:45")).toHaveStyle({ color: "#6A4643" });
    // 1.7.0 E-N01: the initials in cacao on a #EFE1DD disc.
    expect(hero.getByText("VÁ")).toHaveStyle({ color: "#6A4643" });
    expect(hero.getByTestId("next-appointment-initials")).toHaveStyle({
      backgroundColor: "#EFE1DD",
    });
    expect(hero.getByText("Valeria Áñez")).toBeOnTheScreen();
    // §5: she sees no payment word; 2.5: no cancel.
    expect(hero.getByText("Primera evaluación · 45 min")).toBeOnTheScreen();
    expect(hero.queryByText("Cancelar evaluación")).toBeNull();

    // 344p #3: the action sits under the rose card.
    await fireEvent.press(screen.getByRole("button", { name: "Escribirle por WhatsApp" }));
    expect(Linking.openURL).toHaveBeenCalledWith("https://wa.me/59170011001");
  });

  it("lists the rest under «Después» with their day", async () => {
    const screen = await openApp(
      agendaOf([
        entry("evaluation-1", inDays(1), "09:45", "Valeria Áñez", "first"),
        {
          ...entry("evaluation-2", inDays(3), "11:15", "Lucía Justiniano", "follow_up"),
          paymentConfirmed: true,
        },
        entry("evaluation-3", inDays(4), "10:30", "Carla Prueba", "first"),
      ]),
    );

    await screen.findByTestId("next-appointment");
    expect(screen.getByText("Después")).toBeOnTheScreen();
    // Redesign E-N01: the hour alone in the column, the day on the quiet line.
    expect(screen.getByText("11:15")).toBeOnTheScreen();
    expect(screen.getByText(`${formatListDate(inDays(3))} · Seguimiento`)).toBeOnTheScreen();
    expect(screen.getByText("10:30")).toBeOnTheScreen();
    expect(screen.getByText(`${formatListDate(inDays(4))} · Primera evaluación`)).toBeOnTheScreen();
    expect(screen.getByLabelText(/^11:15, 45 min, Lucía Justiniano, /)).toBeOnTheScreen();
    expect(screen.queryByText("Cancelar evaluación")).toBeNull();
  });

  it("says why there is no WhatsApp when her phone cannot open it", async () => {
    const screen = await openApp(
      agendaOf([entry("evaluation-1", inDays(1), "09:45", "Valeria Áñez", "first")]),
    );

    const hero = within(await screen.findByTestId("next-appointment"));
    expect(hero.queryByRole("button", { name: "Escribirle por WhatsApp" })).toBeNull();
    expect(hero.getByText("Sin teléfono para WhatsApp")).toBeOnTheScreen();
    expect(screen.queryByText("Después")).toBeNull();
  });

  // Decision 2.2 (E-N01, N04): the trainer's week strip with each day's count and «Hoy».
  it("counts the week's evaluations and shows a chosen day alone", async () => {
    const screen = await openApp(
      agendaOf([
        entry("evaluation-1", inDays(0), "23:00", "Valeria Áñez", "first"),
        entry("evaluation-2", inDays(2), "09:00", "Lucía Justiniano", "follow_up"),
        entry("evaluation-3", inDays(2), "10:00", "Carla Prueba", "first"),
      ]),
    );

    await screen.findByTestId("next-appointment");
    expect(screen.getByText("Esta semana · evaluaciones")).toBeOnTheScreen();
    expect(screen.getByTestId(`agenda-week-${inDays(0)}-count`)).toHaveTextContent("1");
    expect(screen.getByTestId(`agenda-week-${inDays(1)}-count`)).toHaveTextContent("—");
    expect(screen.getByTestId(`agenda-week-${inDays(2)}-count`)).toHaveTextContent("2");

    await fireEvent.press(screen.getByTestId(`agenda-week-${inDays(2)}`));
    await waitFor(() => expect(screen.queryByText("Valeria Áñez")).toBeNull());
    expect(
      within(screen.getByTestId("next-appointment")).getByText("Lucía Justiniano"),
    ).toBeOnTheScreen();
    expect(screen.getByText("Carla Prueba")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Hoy" }));
    expect(await screen.findByText("Valeria Áñez")).toBeOnTheScreen();
  });

  // N01T: on a tablet the empty agenda keeps the 560 pt centred column.
  it("centres the empty agenda in its 560 pt column on a tablet", async () => {
    const dimensions = jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 834, height: 1194, scale: 2, fontScale: 1 });
    const screen = await openApp(agendaOf([]));

    await waitFor(() => expect(screen.getByText("No tienes evaluaciones")).toBeOnTheScreen());
    // E-N04: no note under the title, the week strip stays above it.
    expect(screen.queryByText(/Revisa tu disponibilidad/)).toBeNull();
    expect(screen.getByText("Esta semana · evaluaciones")).toBeOnTheScreen();
    // 10A: the greeting keeps the column's edges.
    expect(screen.getByTestId("root-header-content")).toHaveStyle({ maxWidth: 560 });
    expect(screen.getByTestId("agenda-empty-column")).toHaveStyle({
      alignSelf: "center",
      maxWidth: 560,
    });
    dimensions.mockRestore();
  });
});
