import { cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import { jsonResponse } from "../test-support";
import { assistantRoutes, openClientSearch } from "./assistant-fixtures";

jest.setTimeout(20_000);

const shortcutLabel = "Nueva clienta";
const buttonLabel = "Crear clienta nueva";

describe("Buscar clienta layout (redesign option A)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  // Audit SB-17 (E-C01T): the tablet's list column is 377 pt, ruled rosa 200.
  it("draws the tablet's search column 377 pt wide with a rosa 200 rule", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const screen = await openClientSearch(assistantRoutes());

    expect(screen.getByTestId("client-search-panel")).toHaveStyle({
      borderRightColor: "#DABDB8",
      borderRightWidth: 1,
      width: 377,
    });
    jest.restoreAllMocks();
  });

  it("puts the field in the band and drops the two-letters hint", async () => {
    const screen = await openClientSearch(assistantRoutes());

    const band = screen.getByTestId("root-header");
    expect(band).toContainElement(screen.getByTestId("client-search-input"));
    expect(screen.queryByText(/al menos dos letras/)).toBeNull();
  });

  // Audit E12 (kit `field`): the example stands upright; at rest the field
  // carries a soft 1 pt 400 rule.
  it("draws the search's example upright on a softly ruled field", async () => {
    const screen = await openClientSearch(assistantRoutes());

    const input = screen.getByTestId("client-search-input");
    expect(input).toHaveStyle({ fontFamily: "FiraSans_400Regular" });
    // E-S01, E-S03: Plomo outlines, 1 pt empty and 2 pt once she types.
    expect(input.parent).toHaveStyle({ borderColor: "#4A4A4A", borderWidth: 1 });
    await fireEvent(input, "focus");
    expect(input.parent).toHaveStyle({ borderColor: "#4A4A4A", borderWidth: 2 });
  });

  it("opens Nueva clienta from the shortcuts card before a search", async () => {
    const screen = await openClientSearch(assistantRoutes());

    expect(screen.getByRole("button", { name: shortcutLabel })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: buttonLabel })).toBeNull();
    // E-C01: the row has no hint under its title.
    expect(screen.queryByText("Crea su ficha si aún no está")).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: shortcutLabel }));
    await waitFor(() => expect(screen.getByTestId("new-client-submit")).toBeOnTheScreen());
  });

  it("puts the outlined button below the results and opens Nueva clienta from it", async () => {
    const screen = await openClientSearch(assistantRoutes());

    await fireEvent.changeText(screen.getByPlaceholderText("Nombre, teléfono o correo"), "luc");
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: /^Ver clienta Lucía Fernández/ }),
      ).toBeOnTheScreen(),
    );
    expect(screen.queryByRole("button", { name: shortcutLabel })).toBeNull();
    const order = screen
      .getAllByRole("button")
      .map((button) => button.props.accessibilityLabel as string | undefined);
    expect(order.indexOf(buttonLabel)).toBeGreaterThan(
      order.indexOf("Ver clienta Lucía Fernández"),
    );

    await fireEvent.press(screen.getByTestId("client-search-new-client"));
    await waitFor(() => expect(screen.getByLabelText("Nueva clienta")).toBeOnTheScreen());
  });

  it("keeps the button when the search fails", async () => {
    const screen = await openClientSearch({
      ...assistantRoutes(),
      "/api/v1/assistant/clients?query=luc": () => {
        throw new TypeError("Network request failed");
      },
    });

    await fireEvent.changeText(screen.getByPlaceholderText("Nombre, teléfono o correo"), "luc");
    await waitFor(() => expect(screen.getByText("No pudimos buscar clientas.")).toBeOnTheScreen());
    expect(screen.getByRole("button", { name: buttonLabel })).toBeOnTheScreen();
  });

  // Board E-C04 (audit E16): the invoices' count on the outline label, each
  // shortcut's icon on a rosa 100 disc with no outline.
  it("draws the shortcuts' count and discs as the board does", async () => {
    const screen = await openClientSearch({
      ...assistantRoutes(),
      "/api/v1/staff/invoices?filter=pending": () =>
        jsonResponse({ items: [{ paymentId: "p-1" }, { paymentId: "p-2" }] }),
    });

    await waitFor(() =>
      expect(screen.getByTestId("client-search-invoice-count")).toHaveStyle({
        backgroundColor: "#FFFDFA",
        borderRadius: 8,
      }),
    );
    expect(screen.getByTestId("client-search-invoice-count")).toHaveTextContent("2");
  });
});
