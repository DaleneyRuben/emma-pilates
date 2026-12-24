import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions, StyleSheet } from "react-native";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";

const profile = {
  id: "client-1",
  name: "Mariana Peña",
  email: "mariana@example.com",
  phone: null,
  referralCode: "REF-MARIANA",
};

const plans = [
  {
    id: "plan-8",
    name: "Paquete de 8 clases",
    durationDays: 30,
    weeklyClassCap: null,
    durationMonths: 1,
    classAllowance: 8,
    priceCentavos: 56_000,
  },
  {
    id: "plan-36",
    name: "Trimestral 36 clases",
    durationDays: 90,
    weeklyClassCap: null,
    recommendedWeeklyClasses: 4,
    durationMonths: 3,
    classAllowance: 36,
    priceCentavos: 210_000,
  },
];

describe("Client Plans", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("lists the Plans from Home and opens a Plan detail", async () => {
    const fetcher = routeFetcher({
      "/api/v1/clients/current": () => jsonResponse(profile),
      "/api/v1/clients/current/subscription": () =>
        jsonResponse({ status: "none", subscription: null }),
      "/api/v1/plans": () => jsonResponse(plans),
      "/api/v1/plans/plan-36": () => jsonResponse(plans[1]),
    });
    const screen = await render(<App runtime={createClientRuntime(fetcher)} />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Comprar un plan" })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: "Comprar un plan" }));

    await waitFor(() => {
      expect(screen.getByText("Elige tu plan")).toBeOnTheScreen();
      // Round 2 (C08): the card names the classes; the tab already says the duration.
      expect(screen.getByText("8 clases")).toBeOnTheScreen();
    });
    // C08c: a new client opens on Mensual; each Plan is a card with its price per class.
    expect(screen.getByRole("tab", { name: "Mensual" })).toHaveProp("accessibilityState", {
      selected: true,
    });
    // Round 2 (C08): no «Válido por 30 días» on the card, the tab says it.
    expect(screen.queryByText(/Válido/)).toBeNull();
    expect(screen.getByText("Bs 560")).toBeOnTheScreen();
    expect(screen.getByText("Bs 70 por clase")).toBeOnTheScreen();
    // Without a discount there is no launch banner.
    expect(screen.queryByText("Oferta por tiempo limitado · 15 % en tu plan")).toBeNull();
    // Without a one-class Plan there is no «¿Solo quieres probar?».
    expect(screen.queryByText("¿Solo quieres probar?")).toBeNull();
    expect(screen.queryByText("Paquete de 8 clases")).toBeNull();
    expect(screen.queryByText("36 clases")).toBeNull();

    // C08c2: Trimestral shows the 90-day Plans with their recommendation, never a cap.
    await fireEvent.press(screen.getByRole("tab", { name: "Trimestral" }));
    // Round 2 (C08c2): «36 clases», the recommendation on its own line, no «Válido 90 días».
    expect(await screen.findByText("Recomendado: 4 por semana")).toBeOnTheScreen();
    expect(screen.getByText("36 clases")).toBeOnTheScreen();
    expect(screen.queryByText("Trimestral 36 clases")).toBeNull();
    expect(screen.queryByText(/Válido/)).toBeNull();
    expect(screen.getByText("Bs 2.100")).toBeOnTheScreen();
    expect(screen.getByText("Bs 58 por clase")).toBeOnTheScreen();
    expect(screen.queryByText(/hasta \d+ por semana/i)).toBeNull();
    expect(screen.queryByText(/\bmes(es)?\b/)).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: /^Trimestral 36 clases,/ }));

    // The loading state shares the «Detalle del plan» heading, so wait for the Plan itself.
    await waitFor(() => {
      expect(screen.getByText("90 días desde la fecha de inicio")).toBeOnTheScreen();
    });
    // Round 2 (C09): no price card on top; the price lives in the breakdown and «Pagar».
    expect(screen.queryByTestId("plan-hero")).toBeNull();
    expect(screen.queryByText(/Válido por/)).toBeNull();
    // booking ADR-0016: no Weekly Cap; C09 shows the recommendation as advice
    // (follow-up 334).
    expect(screen.getByText("Recomendado: 4 clases por semana")).toBeOnTheScreen();
    expect(screen.queryByText(/hasta \d+ (clases )?por semana/i)).toBeNull();
    expect(screen.queryByText(/\bmes(es)?\b/)).toBeNull();
    // EncabezadoA (FIX-089): the header names the Plan, so the hero below it
    // does not say it a second time.
    expect(
      within(screen.getByTestId("screen-top-bar")).getByLabelText("Trimestral 36 clases"),
    ).toBeOnTheScreen();
    // Round 2 (C09): the title already says the classes.
    expect(screen.queryByText(/presencial/)).toBeNull();
    expect(screen.getByText("Total")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Pagar Bs 2.100" })).toBeOnTheScreen();
    expect(screen.queryByText("Pagas por QR y subes tu comprobante")).toBeNull();
    // C09s: without a discount there is no «Desglose» and no «Precio del plan», only the total.
    expect(screen.queryByText("Descuento 15 %")).toBeNull();
    expect(screen.queryByText("Desglose")).toBeNull();
    expect(screen.queryByText("Precio del plan")).toBeNull();
  });

  it("shows a founder the discounted price and the struck list price", async () => {
    const founderPlans = [
      {
        ...plans[0],
        priceCentavos: 47_600,
        listPriceCentavos: 56_000,
      },
      { ...plans[1], id: "plan-1", classAllowance: 1, durationDays: 30, priceCentavos: 8_000 },
    ];
    const fetcher = routeFetcher({
      "/api/v1/clients/current": () => jsonResponse(profile),
      "/api/v1/clients/current/subscription": () =>
        jsonResponse({ status: "none", subscription: null }),
      "/api/v1/plans": () => jsonResponse(founderPlans),
      "/api/v1/plans/plan-8": () => jsonResponse(founderPlans[0]),
    });
    const screen = await render(<App runtime={createClientRuntime(fetcher)} />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Comprar un plan" })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: "Comprar un plan" }));

    await waitFor(() => {
      expect(screen.getByText("Bs 476")).toBeOnTheScreen();
    });
    expect(screen.getByText("Bs 560")).toBeOnTheScreen();
    // C08c: the one-class Plan is the anchor above the tabs, its price from the data.
    expect(screen.getByText("¿Solo quieres probar?")).toBeOnTheScreen();
    expect(screen.getByText("Clase suelta · Bs 80 · 30 días")).toBeOnTheScreen();
    expect(screen.getAllByText("Bs 560")).toHaveLength(1);
    expect(screen.getByText("Bs 60 por clase")).toBeOnTheScreen();
    // Redesign C08: the price is the row's Lora figure, on the name's line.
    expect(screen.getByText("Bs 476")).toHaveStyle({
      fontFamily: "CrimsonPro_600SemiBold",
      fontSize: 20,
    });
    // Walkthrough n.º 13: the launch banner, never «fundadora».
    expect(screen.getByText("Oferta por tiempo limitado · 15 % en tu plan")).toBeOnTheScreen();
    // Redesign C08: the offer is an informative line on a white strip, radius 14.
    expect(screen.getByTestId("plans-launch-banner")).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderRadius: 14,
    });
    expect(screen.queryByText(/fundadora/i)).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: /^Paquete de 8 clases,/ }));
    await waitFor(() => {
      expect(screen.getByText("Desglose")).toBeOnTheScreen();
    });
    // Walkthrough n.º 14: the breakdown shows the discount; round 2 (C09) has no hero.
    expect(screen.queryByTestId("plan-hero")).toBeNull();
    expect(screen.queryByText("15 % de descuento")).toBeNull();
    expect(screen.getByText("Precio del plan")).toBeOnTheScreen();
    expect(screen.getByText("Descuento 15 %")).toBeOnTheScreen();
    expect(screen.getByText("−Bs 84")).toHaveStyle({ color: "#4A4A4A" });
    expect(screen.getAllByText("Bs 476").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Bs 560").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Pagar Bs 476" })).toBeOnTheScreen();
  });

  it("reads the price, and the list price when shown, in the plan card label", async () => {
    const founderPlans = [
      { ...plans[0], priceCentavos: 47_600, listPriceCentavos: 56_000 },
      plans[1],
    ];
    const fetcher = routeFetcher({
      "/api/v1/clients/current": () => jsonResponse(profile),
      "/api/v1/clients/current/subscription": () =>
        jsonResponse({ status: "none", subscription: null }),
      "/api/v1/plans": () => jsonResponse(founderPlans),
    });
    const screen = await render(<App runtime={createClientRuntime(fetcher)} />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Comprar un plan" })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: "Comprar un plan" }));

    expect(
      await screen.findByRole("button", { name: "Paquete de 8 clases, Bs 476, antes Bs 560" }),
    ).not.toHaveProp("accessibilityHint");
    await fireEvent.press(screen.getByRole("tab", { name: "Trimestral" }));
    expect(
      screen.getByRole("button", { name: "Trimestral 36 clases, Bs 2.100" }),
    ).toBeOnTheScreen();
  });

  // BKM-019: with 10 or fewer launch places left, the strong line with the count.
  it.each([
    [6, "¡Quedan solo 6 lugares con 15 % de descuento!"],
    [1, "¡Queda solo 1 lugar con 15 % de descuento!"],
  ])("warns when %i launch places are left", async (placesLeft, line) => {
    const founderPlans = [
      {
        ...plans[0],
        priceCentavos: 47_600,
        listPriceCentavos: 56_000,
        launchPlacesLeft: placesLeft,
      },
      plans[1],
    ];
    const fetcher = routeFetcher({
      "/api/v1/clients/current": () => jsonResponse(profile),
      "/api/v1/clients/current/subscription": () =>
        jsonResponse({ status: "none", subscription: null }),
      "/api/v1/plans": () => jsonResponse(founderPlans),
    });
    const screen = await render(<App runtime={createClientRuntime(fetcher)} />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Comprar un plan" })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: "Comprar un plan" }));

    expect(await screen.findByText(line)).toBeOnTheScreen();
    // C08b (1-39): the offer's own white strip, not a rose card.
    expect(screen.getByTestId("plans-launch-banner")).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderRadius: 14,
    });
    expect(screen.queryByText("Oferta por tiempo limitado · 15 % en tu plan")).toBeNull();
    expect(screen.queryByText(/fundadora|40/i)).toBeNull();
  });

  // C08, 08T: a Plan with no badge is a closed Rosa empolvado tile in cacao.
  it("draws a Plan without a badge as a closed rose tile", async () => {
    const fetcher = routeFetcher({
      "/api/v1/clients/current": () => jsonResponse(profile),
      "/api/v1/clients/current/subscription": () =>
        jsonResponse({ status: "none", subscription: null }),
      "/api/v1/plans": () => jsonResponse([{ ...plans[0], badge: null }]),
    });
    const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
    await fireEvent.press(await screen.findByRole("button", { name: "Comprar un plan" }));

    const card = await screen.findByTestId("plan-card-plan-8");
    expect(card).toHaveStyle({ backgroundColor: "#DABDB8", borderRadius: 20 });
    expect(StyleSheet.flatten(card.props.style).borderTopWidth ?? 0).toBe(0);
    expect(within(card).getByText("8 clases")).toHaveStyle({ color: "#6A4643" });
    expect(within(card).getByText(/por clase$/)).toHaveStyle({ color: "#6A4643" });
  });

  // 08T: a row of tiles 12 pt apart, each with its own height beside a badged one.
  it("keeps each tile's own height on a tablet", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ fontScale: 1, height: 1194, scale: 2, width: 834 });
    const fetcher = routeFetcher({
      "/api/v1/clients/current": () => jsonResponse(profile),
      "/api/v1/clients/current/subscription": () =>
        jsonResponse({ status: "none", subscription: null }),
      "/api/v1/plans": () => jsonResponse([{ ...plans[0], badge: "Ideal para empezar" }]),
    });
    const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
    await fireEvent.press(await screen.findByRole("button", { name: "Comprar un plan" }));

    expect(await screen.findByTestId("tablet-grid-row")).toHaveStyle({
      alignItems: "flex-start",
      gap: 12,
    });
    expect(
      StyleSheet.flatten(screen.getByTestId("plan-card-plan-8").props.style),
    ).not.toHaveProperty("flex");
    jest.restoreAllMocks();
  });

  // C08c style A: a 600 border and a 600 band holding the badge, never «la más elegida».
  it("draws a Plan's badge as a band on top of its card", async () => {
    const badged = [
      { ...plans[0], badge: "Ideal para empezar" },
      { ...plans[1], id: "plan-1", classAllowance: 1, durationDays: 30, priceCentavos: 8_000 },
    ];
    const fetcher = routeFetcher({
      "/api/v1/clients/current": () => jsonResponse(profile),
      "/api/v1/clients/current/subscription": () =>
        jsonResponse({ status: "none", subscription: null }),
      "/api/v1/plans": () => jsonResponse(badged),
      "/api/v1/plans/plan-1": () => jsonResponse(badged[1]),
    });
    const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
    await fireEvent.press(await screen.findByRole("button", { name: "Comprar un plan" }));

    const card = await screen.findByTestId("plan-card-plan-8");
    expect(card).toHaveStyle({ borderColor: "#4A4A4A", borderTopWidth: 2, borderWidth: 2 });
    expect(StyleSheet.flatten(card.props.style)).not.toHaveProperty("boxShadow");
    expect(
      within(screen.getByTestId("plan-badge-plan-8")).getByText("Ideal para empezar"),
    ).toHaveStyle({
      color: "#FFFDFA",
      textTransform: "uppercase",
    });
    expect(screen.getByTestId("plan-badge-plan-8")).toHaveStyle({ backgroundColor: "#93615D" });
    expect(
      within(screen.getByTestId("plan-badge-plan-8")).getByTestId("glyph-heart", {
        includeHiddenElements: true,
      }),
    ).toHaveProp("stroke", "#FFFDFA");
    expect(screen.queryByText(/la más elegida/i)).toBeNull();
    expect(screen.queryByTestId("ground-decoration-rama")).toBeNull();

    // Tapping the anchor opens the Clase suelta like any Plan.
    await fireEvent.press(screen.getByRole("button", { name: /^¿Solo quieres probar\?/ }));
    expect(await screen.findByText("Total")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Pagar Bs 80" })).toBeOnTheScreen();
  });

  // Follow-up 338b (C08m): without a visible Plan, Elige tu plan says what is coming.
  it("shows what is coming when no Plan is visible", async () => {
    const fetcher = routeFetcher({
      "/api/v1/clients/current": () => jsonResponse(profile),
      "/api/v1/clients/current/subscription": () =>
        jsonResponse({ status: "none", subscription: null }),
      "/api/v1/plans": () => jsonResponse([]),
    });
    const screen = await render(<App runtime={createClientRuntime(fetcher)} />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Comprar un plan" })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: "Comprar un plan" }));

    await waitFor(() => {
      expect(
        screen.getByRole("header", { name: "Muy pronto abrimos Emma Pilates Studio" }),
      ).toBeOnTheScreen();
    });
    // C08m, 08Tm: an inner screen that keeps the ground's branch.
    expect(screen.getByTestId("ground-decoration-rama")).toBeOnTheScreen();
  });
});
