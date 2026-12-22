import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

const hidden = { includeHiddenElements: true };

const profile = {
  id: "client-1",
  name: "Carla Méndez",
  email: "carla@example.com",
  phone: null,
  referralCode: "REF-CARLA",
};

const trimestral = {
  id: "subscription-1",
  planName: "Trimestral",
  originalClassAllowance: 36,
  remainingClassAllowance: 25,
  startsOn: "2026-11-05",
  endsOn: "2099-02-05",
};

async function openHome(subscription: unknown) {
  const screen = await render(
    <App
      runtime={createClientRuntime(
        routeFetcher({
          "/api/v1/clients/current": () => jsonResponse(profile),
          "/api/v1/clients/current/subscription": () => jsonResponse(subscription),
        }),
      )}
    />,
  );
  await waitFor(() => expect(screen.getByText("Hola, Carla")).toBeOnTheScreen());
  return screen;
}

// FIX-082 (design audit 2026-11-18, Inicio option A): «Reservar una clase»
// is the one solid action, the Plan is a light row tappable as a whole with
// a chevron.
describe("Client Inicio, option A", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  // Follow-up 285: a root screen's title is the band's `titulo-pagina`, Lora 30.
  it("titles Inicio like every root screen, with a Rosa profundo bell", async () => {
    const screen = await openHome({ status: "active", subscription: trimestral });

    expect(screen.getByRole("header", { name: "Inicio" })).toHaveStyle({
      fontFamily: "Oranienbaum_400Regular",
      fontSize: 34,
    });
    expect(screen.getByTestId("glyph-bell", hidden)).toHaveProp("stroke", "#4A4A4A");
  });

  it("makes «Reservar una clase» the one solid button", async () => {
    const screen = await openHome({ status: "active", subscription: trimestral });

    const book = screen.getByRole("button", { name: "Reservar una clase" });
    expect(book).toHaveStyle({ backgroundColor: "#93615D", minHeight: 52 });
    expect(screen.getAllByTestId("shortcut-disc")).toHaveLength(2);

    await fireEvent.press(book);
    // The Reservar tab's Lora 30 heading, not the tab button of the same name.
    await waitFor(() =>
      expect(screen.getByRole("header", { name: "Reservar" })).toHaveStyle({ fontSize: 34 }),
    );
  });

  it("draws the Plan as a white card with its ring, with no Mi plan pill", async () => {
    const screen = await openHome({ status: "active", subscription: trimestral });

    const row = screen.getByTestId("home-plan-card");
    // Redesign C02 (rule 20): the ring says what is left of how many.
    expect(row).toHaveStyle({ backgroundColor: "#FFFDFA" });
    const inRow = within(row);
    expect(inRow.getByText("25")).toHaveStyle({ color: "#4A4A4A", fontSize: 26 });
    expect(inRow.getByText(/^de \d+$/)).toHaveStyle({ fontSize: 12 });
    expect(inRow.getByText("Trimestral")).toBeOnTheScreen();
    // Follow-up 332 (C02o2): no weekly cap and no end date on Inicio.
    expect(inRow.getByText("Te quedan 25 clases")).toBeOnTheScreen();
    expect(inRow.getByTestId("chevron", hidden)).toBeOnTheScreen();
    expect(screen.queryByText("Activo")).toBeNull();
    expect(screen.queryByRole("button", { name: "Mi plan" })).toBeNull();
    expect(
      screen.getByRole("button", {
        name: "Mi plan, Trimestral, 25 de 36 clases, Te quedan 25 clases",
      }),
    ).toBeOnTheScreen();
  });

  // The tablet carousel stops at 720 pt from the left edge (UX-012), so the
  // button and the row under it line up with it instead of centring.
  it("lines the button and the Plan row up with the promotion on a tablet", async () => {
    const screen = await openHome({ status: "active", subscription: trimestral });

    expect(screen.getByTestId("home-book-frame")).toHaveStyle({
      alignSelf: "flex-start",
      maxWidth: 720,
    });
    expect(screen.getByTestId("home-plan-count")).toHaveStyle({
      alignSelf: "flex-start",
      maxWidth: 720,
    });
  });

  it("opens Mi plan from anywhere on the Plan row", async () => {
    const screen = await openHome({ status: "active", subscription: trimestral });

    await fireEvent.press(screen.getByRole("button", { name: /^Mi plan, Trimestral/ }));

    await waitFor(() => expect(screen.getByRole("header", { name: "Mi plan" })).toBeOnTheScreen());
  });

  it("counts the gift classes in the classes left", async () => {
    const screen = await openHome({
      status: "active",
      subscription: { ...trimestral, extraClasses: 1 },
    });

    const inRow = within(screen.getByTestId("home-plan-card"));
    expect(inRow.getByText("26")).toBeOnTheScreen();
    expect(inRow.getByText(/^de \d+$/)).toBeOnTheScreen();
    expect(inRow.getByText("Te quedan 26 clases")).toBeOnTheScreen();
    expect(screen.queryByText(/esta semana/i)).toBeNull();
  });

  // Review of FIX-082: the Guest Pass card keeps its own action, so no second
  // solid button, and it lines up with the promotion on a tablet.
  it("leaves the solid button to the Guest Pass card", async () => {
    const screen = await openHome({
      status: "active",
      subscription: {
        ...trimestral,
        planName: "Pase de invitada",
        originalClassAllowance: 1,
        remainingClassAllowance: 1,
        guestPass: { usedClassStartsAt: null },
      },
    });

    await waitFor(() => expect(screen.getByTestId("home-guest-pass-card")).toBeOnTheScreen());
    expect(screen.queryByTestId("home-book")).toBeNull();
    expect(screen.getByTestId("home-guest-pass-card")).toHaveStyle({ alignSelf: "flex-start" });
  });

  // Follow-up 332 (C02q): the title warns, so the row carries no pill.
  it("warns in the title instead of a «Por vencer» pill", async () => {
    const endsOn = new Date(Date.now() + 2 * 86_400_000).toLocaleDateString("en-CA", {
      timeZone: "America/La_Paz",
    });
    const screen = await openHome({
      status: "expiring_soon",
      subscription: { ...trimestral, remainingClassAllowance: 1, endsOn },
    });

    const inRow = within(screen.getByTestId("home-plan-card"));
    expect(inRow.getByText("1")).toBeOnTheScreen();
    expect(inRow.getByText("Tu plan termina en 2 días")).toBeOnTheScreen();
    expect(inRow.getByText("Te queda 1 clase")).toBeOnTheScreen();
    expect(inRow.queryByTestId("exception-pill")).toBeNull();
    expect(screen.queryByText("Por vencer")).toBeNull();
  });

  it("draws the other shortcuts as closed rose tiles with the icon on a 100 disc", async () => {
    const screen = await openHome({ status: "active", subscription: trimestral });

    for (const label of ["Evaluación nutricional", "Invita a una amiga"]) {
      expect(screen.getByRole("button", { name: label })).toHaveStyle({
        backgroundColor: "#DABDB8",
      });
    }
    expect(screen.getByTestId("glyph-leaf", hidden)).toHaveProp("stroke", "#6A4643");
    expect(screen.queryByTestId("glyph-calendar", hidden)).toBeNull();
  });
});
