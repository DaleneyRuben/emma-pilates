import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache, textVariants } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import {
  assistantRoutes,
  from,
  lucia,
  openClientSearch,
  openLucia,
  session,
  until,
} from "./assistant-fixtures";

jest.setTimeout(20_000);

const hidden = { includeHiddenElements: true };

// MOB-042: S04's result is an avatar, the name over the contact, and the
// chevron; S07 draws the picker pill and the shared Session card.
describe("Assistant rows", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("draws the search result as a v2 person row in a Lino group", async () => {
    const screen = await openClientSearch(assistantRoutes());

    await fireEvent.changeText(screen.getByPlaceholderText("Nombre, teléfono o correo"), "luc");
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /^Ver clienta Lucía Fernández/ }),
      ).toBeOnTheScreen();
    });

    const row = screen.getByRole("button", { name: /^Ver clienta Lucía Fernández/ });
    expect(row).toHaveStyle({ alignItems: "center", flexDirection: "row", minHeight: 64 });
    // A screen reader hears the phone and the email the row shows.
    expect(row).toHaveProp(
      "accessibilityLabel",
      `Ver clienta Lucía Fernández, 🇧🇴 +591 70011001, ${lucia.email}`,
    );
    // FIX-089 (ListaC): bold Crema initials on a Palo de rosa circle, in
    // 14/600 from 30 to 40 pt (audit 2-22).
    expect(screen.getByText("LF")).toHaveStyle({
      ...textVariants["boton-chico"],
      color: "#4A4A4A",
    });
    expect(screen.getByText("Lucía Fernández")).toHaveStyle({ color: "#4A4A4A", fontSize: 16 });
    expect(screen.getByText("🇧🇴 +591 70011001")).toHaveStyle({
      color: "#4A4A4A",
      fontSize: 14,
    });
    expect(within(row).getByTestId("chevron", hidden)).toHaveProp("stroke", "#4A4A4A");
  });

  it("reads the state of a person who waits or whose plan is paused", async () => {
    const screen = await openClientSearch({
      ...assistantRoutes(),
      "/api/v1/assistant/clients?query=luc": () =>
        jsonResponse([
          { ...lucia, accountStatus: "pending" },
          { ...lucia, id: "client-paused", name: "Lucía Mamani", pausedUntil: "2026-12-30" },
        ]),
    });

    await fireEvent.changeText(screen.getByPlaceholderText("Nombre, teléfono o correo"), "luc");

    expect(
      await screen.findByRole("button", { name: /^Ver clienta Lucía Fernández, .*, Pendiente$/ }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole("button", { name: /^Ver clienta Lucía Mamani, .*, En pausa$/ }),
    ).toBeOnTheScreen();
  });

  it("draws the picker pill and the Session card on the booking screen", async () => {
    const screen = await openLucia(assistantRoutes());

    await fireEvent.press(screen.getByRole("button", { name: "Reservar clase" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Sucursal: Centro" })).toBeOnTheScreen();
    });
    // Redesign E-R01: the header names her, so no banner.
    expect(screen.queryByTestId("client-banner")).toBeNull();
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /^Reformer Pilates \d/ })).toBeOnTheScreen();
    });
    // FIX-089 (ClaseE): today's only class leads as the hero, «N/M reservas»
    // (redesign round 2), no pill; the trainer alone, the branch is in the filters.
    const card = within(screen.getByRole("button", { name: /^Reformer Pilates \d/ }));
    expect(card.getByText(/ · Reformer Pilates$/)).toHaveStyle({ color: "#6A4643" });
    expect(card.getByText("Emma Vargas")).toBeOnTheScreen();
    expect(card.getByText("6/12 reservas")).toBeOnTheScreen();
    expect(card.queryByTestId("exception-pill")).toBeNull();
    expect(
      screen.getByText(/^(Hoy|[A-ZÁÉÍÓÚ][a-záéíóú]+ \d+ de [a-z]+) · 1 clase$/),
    ).toBeOnTheScreen();
  });

  // FIX-089: a full class is the exception, so only it takes the 50 pill.
  it("draws a full class with the exception pill", async () => {
    const full = { ...session, id: "session-full", bookedCount: 12, availableSeats: 0 };
    const screen = await openLucia({
      ...assistantRoutes(),
      [`/api/v1/sessions?branchId=branch-centro&from=${encodeURIComponent(from)}&until=${encodeURIComponent(until)}&limit=100&includeCancelled=true`]:
        () => jsonResponse([session, full]),
    });

    await fireEvent.press(screen.getByRole("button", { name: "Reservar clase" }));
    await waitFor(() => {
      expect(screen.getAllByRole("button", { name: /^Reformer Pilates \d/ })).toHaveLength(2);
    });
    const cards = screen
      .getAllByRole("button", { name: /^Reformer Pilates \d/ })
      .map((card) => within(card));
    expect(cards[0].getByText("6/12 reservas")).toBeOnTheScreen();
    expect(cards[0].queryByTestId("exception-pill")).toBeNull();
    expect(cards[1].getByTestId("exception-pill")).toHaveStyle({ backgroundColor: "#FFFDFA" });
    expect(cards[1].getByText("Llena")).toBeOnTheScreen();
    // A screen reader hears the trainer too.
    const labels = screen
      .getAllByRole("button", { name: /^Reformer Pilates \d/ })
      .map((card) => String(card.props.accessibilityLabel));
    expect(labels[0]).toMatch(/, Emma Vargas, 6\/12 reservas, /);
    expect(labels[1]).toMatch(/, Emma Vargas, Llena$/);
  });
});
