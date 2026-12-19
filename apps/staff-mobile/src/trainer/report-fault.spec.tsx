import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { Dimensions, type StyleProp, StyleSheet, type ViewStyle } from "react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { routeFetcher } from "../test-support";
import {
  openReport,
  postedBody,
  quantityType,
  routes,
  unit,
  unitType,
} from "./report-fault-fixtures";

const studio = () => [
  unitType("Reformer", [unit("Reformer", 3), unit("Reformer", 5, "out_of_service")]),
  unitType("Mat", [unit("Mat", 1)]),
  quantityType("Balones", 11),
  unitType("Silla", [unit("Silla", 2)]),
];

// S26 (BKO-004, FIX-067): a Trainer reports a fault from a Session of her agenda.
describe("Trainer fault report", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("offers every type as a chip, the Session's first and chosen", async () => {
    const screen = await openReport(routeFetcher(routes(studio())));

    await waitFor(() => expect(screen.getByRole("button", { name: "Reformer" })).toBeSelected());
    expect(screen.getByText("Equipos de la sucursal Equipetrol")).toBeOnTheScreen();
    for (const name of ["Mat", "Balones", "Silla"])
      expect(screen.getByRole("button", { name })).not.toBeSelected();
    expect(screen.queryByRole("tab")).toBeNull();
    expect(screen.getByRole("button", { name: "Reformer 3" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Silla 2" })).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Silla" }));
    expect(screen.getByRole("button", { name: "Silla" })).toBeSelected();
    expect(screen.getByRole("button", { name: "Silla 2" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Reformer 3" })).toBeNull();
  });

  it("sends the chosen unit, what happened, and whether it can be used", async () => {
    const fetcher = routeFetcher(routes(studio()));
    const screen = await openReport(fetcher);

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Reformer 3" })).toBeOnTheScreen(),
    );
    expect(screen.getByRole("button", { name: "Reformer 5, fuera de servicio" })).toBeOnTheScreen();
    // Redesign E-I10 (S7): no «Ej.:» hint, no «Para enviarlo» line, and no
    // sentence under «No se puede usar».
    expect(screen.queryByText(/^Ej\.:/)).toBeNull();
    expect(screen.queryByText(/^Para enviarlo/)).toBeNull();
    expect(screen.queryByText("Nadie debería usarlo hasta que lo arreglen.")).toBeNull();
    expect(screen.queryByRole("button", { name: "Uno más" })).toBeNull();
    expect(screen.getByRole("button", { name: "Enviar reporte" })).toBeDisabled();
    // Audit E33 (E-I10, rule 27): the action ends the form inside its scroll.
    expect(screen.getByTestId("report-fault-actions")).toContainElement(
      screen.getByRole("button", { name: "Enviar reporte" }),
    );

    await fireEvent.press(screen.getByRole("button", { name: "Reformer 3" }));
    await fireEvent.changeText(screen.getByLabelText("¿Qué pasó?"), "El resorte rojo se soltó.");
    await fireEvent.press(screen.getByRole("checkbox", { name: "No se puede usar" }));
    await fireEvent.press(screen.getByRole("button", { name: "Enviar reporte" }));

    await waitFor(() => expect(screen.getByText("Gracias por avisar")).toBeOnTheScreen());
    // Board E-I13: the back control names the class, and the check sits on a
    // 56 pt rosa 100 disc inside the white result card.
    expect(screen.getByText("Reformer Intermedio · 08:00")).toBeOnTheScreen();
    expect(screen.getByTestId("report-fault-sent")).toHaveStyle({
      backgroundColor: "transparent",
      borderRadius: 0,
    });
    expect(
      within(screen.getByTestId("report-fault-sent")).getByTestId("state-screen-disc", {
        includeHiddenElements: true,
      }),
    ).toHaveStyle({ backgroundColor: "#EFE1DD", height: 56 });
    expect(
      screen.getByText(
        // Board E-I13: one sentence and one solid «Listo».
        "Administración ya puede ver la falla del Reformer 3.",
      ),
    ).toBeOnTheScreen();
    expect(postedBody(fetcher)).toEqual([
      { equipmentId: "reformer-3", description: "El resorte rojo se soltó.", outOfService: true },
    ]);

    expect(screen.queryByRole("button", { name: "Volver a la lista" })).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Listo" }));
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Reportar una falla de equipo" }),
      ).toBeOnTheScreen(),
    );
  });

  it("forgets the chosen unit when another type is chosen", async () => {
    const screen = await openReport(routeFetcher(routes(studio())));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Reformer 3" })).toBeOnTheScreen(),
    );
    await fireEvent.press(screen.getByRole("button", { name: "Reformer 3" }));
    await fireEvent.changeText(screen.getByLabelText("¿Qué pasó?"), "Se soltó.");
    await fireEvent.press(screen.getByRole("button", { name: "Mat" }));
    await fireEvent.press(screen.getByRole("button", { name: "Reformer" }));
    expect(screen.getByRole("button", { name: "Reformer 3" })).not.toBeSelected();
    expect(screen.getByRole("button", { name: "Enviar reporte" })).toBeDisabled();
  });

  it("says when the Branch has no Equipment registered", async () => {
    const screen = await openReport(
      routeFetcher(routes([unitType("Reformer", []), quantityType("Balones", 0, 0)])),
    );
    await waitFor(() => expect(screen.getByText("Sin equipos registrados")).toBeOnTheScreen());
    // Board E-I12: the empty block sits in the kit's white tarjeta.
    expect(screen.getByText("Sin equipos registrados").parent?.parent).toHaveStyle({
      backgroundColor: "transparent",
      borderColor: "#DABDB8",
      borderRadius: 0,
    });
    expect(screen.queryByRole("button", { name: "Reformer" })).toBeNull();
    // Redesign E-I12: the note sends her to coordinación; the header is the way out.
    expect(screen.getByText("Avísale a coordinación para que los cargue.")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Volver" })).toBeNull();
    // Redesign E-I10b (E32): a white card with the side drawing.
    expect(
      screen.getByTestId("state-screen-illustration", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
  });

  // Audit SF-18 (E-I10T): on a tablet the header keeps the screen's margin;
  // only the cards sit in the centred 560 pt column.
  it("centres only the cards on a tablet", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const screen = await openReport(routeFetcher(routes(studio())));
    await waitFor(() => expect(screen.getByRole("button", { name: "Reformer" })).toBeOnTheScreen());

    type Node = { parent: Node | null; props: { style?: StyleProp<ViewStyle> } };
    const centred = (node: Node | null): boolean =>
      node !== null &&
      (StyleSheet.flatten(node.props.style)?.maxWidth === 560 || centred(node.parent));
    expect(centred(screen.getByText("Reportar una falla") as unknown as Node)).toBe(false);
    expect(
      StyleSheet.flatten(screen.getByTestId("report-fault-scroll").props.contentContainerStyle),
    ).toMatchObject({ alignSelf: "center", maxWidth: 560 });
    jest.restoreAllMocks();
  });
});
