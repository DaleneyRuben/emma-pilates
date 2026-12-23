import { cleanup, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache, textVariants } from "@pilates/mobile-core";
import { Dimensions, StyleSheet } from "react-native";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import { assistantRoutes, openClientSearch, openLucia, overview } from "./assistant-fixtures";

jest.setTimeout(20_000);

const withoutPlan = () => ({
  ...assistantRoutes(),
  "/api/v1/assistant/clients/client-lucia": () =>
    jsonResponse({ ...overview, subscription: { status: "none", subscription: null } }),
});

// MOB-038: the screens moved onto Superficie, so S06's surfaces follow the frames.
describe("Assistant surfaces on Superficie", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  // 344u (E-C10): with its button it is a closed card, and its border is the
  // line over the rows right under it.
  it("draws S06's «Sin plan activo» as a closed card over the rows", async () => {
    const screen = await openLucia(withoutPlan());

    expect(screen.getByTestId("client-no-plan")).toHaveStyle({
      borderRadius: 20,
      borderWidth: 1,
      paddingHorizontal: 18,
    });
    expect(screen.getByTestId("client-overview-rows")).toHaveStyle({
      borderBottomWidth: 1,
      borderTopWidth: 0,
    });
  });

  // Audit SB-07 (E-C10): «Sin plan activo» carries the kit's banknote.
  it("draws «Sin plan activo» with the banknote icon", async () => {
    const screen = await openLucia(withoutPlan());

    const card = within(screen.getByTestId("client-no-plan"));
    expect(card.getByTestId("glyph-money", { includeHiddenElements: true })).toBeOnTheScreen();
    expect(card.queryByTestId("glyph-card", { includeHiddenElements: true })).toBeNull();
  });

  // Rosa Emma: every empty state is a white card. E-C01T: the panel's prompt
  // is that one card itself, with no second card around it.
  it("draws the tablet's empty panel as one white card", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const screen = await openClientSearch(assistantRoutes());

    const panel = screen.getByText("Selecciona una clienta para ver sus detalles").parent;
    expect(StyleSheet.flatten(panel?.props.style)).toHaveProperty("backgroundColor", "transparent");
    expect(StyleSheet.flatten(panel?.parent?.props.style)).not.toHaveProperty("backgroundColor");
  });

  it("puts the unread count on the bell beside Buscar clienta", async () => {
    const screen = await render(
      <App
        runtime={createStaffRuntime(
          routeFetcher({
            ...assistantRoutes(),
            "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 2 }),
          }),
          "assistant",
        )}
      />,
    );

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Notificaciones, 2 sin leer" })).toBeOnTheScreen();
    });
  });
});

const hidden = { includeHiddenElements: true };

// MOB-039: the cards take the frames' border and radius, and the two empty
// states their icon, titulo-fila title, and copy.
describe("Assistant cards and empty states (MOB-039)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("groups S06's Bookings and history as rows on Lino", async () => {
    const screen = await openLucia(assistantRoutes());

    expect(screen.getByText("Historial de clases")).toBeOnTheScreen();
    expect(screen.getByTestId("client-overview-history").parent).toHaveStyle({
      backgroundColor: "transparent",
      borderRadius: 0,
    });
  });

  it("offers S06's cash sale from «Sin plan activo» with the board's copy", async () => {
    const screen = await openLucia(withoutPlan());

    // E-C10: the state alone, no note under «Sin plan activo».
    expect(screen.getByText("Sin plan activo")).toBeOnTheScreen();
    expect(
      screen.queryByText("Registra un pago para activar un plan y poder reservarle clases."),
    ).toBeNull();
    expect(screen.getByRole("button", { name: "Registrar pago" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Reservar clase" })).toBeNull();
  });

  it("draws the tablet's empty panel with the person icon on its disc, a titulo-fila title, and its helper", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const screen = await openClientSearch(assistantRoutes());

    // Rosa Emma: the glyph sits on the 64 pt 50 disc.
    expect(screen.getByTestId("empty-state-disc")).toBeOnTheScreen();
    expect(screen.getByTestId("empty-state-icon-person", hidden)).toBeOnTheScreen();
    expect(screen.getByText("Selecciona una clienta para ver sus detalles")).toHaveStyle(
      textVariants["titulo-fila"],
    );
    // §3.6: an empty state is its drawing and one sentence, no second line.
    expect(
      screen.queryByText(
        "Busca por nombre, teléfono o correo en el panel izquierdo. Su ficha se abrirá aquí, sin perder la lista.",
      ),
    ).toBeNull();
  });
});
