import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { formatCivilDate } from "../home/home-format";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";
import { pausedView } from "./paused-plan-test-support";

jest.setTimeout(20_000);

async function openMiPlan(view: unknown, onPerfil?: (card: ReturnType<typeof within>) => void) {
  const screen = await render(
    <App
      runtime={createClientRuntime(
        routeFetcher({
          "/api/v1/clients/current": () =>
            jsonResponse({ id: "client-1", name: "Gilian Tejada", email: "gilian@example.com" }),
          "/api/v1/clients/current/subscription": () => jsonResponse(view),
        }),
      )}
    />,
  );
  await waitFor(() => expect(screen.getByRole("tab", { name: "Perfil" })).toBeOnTheScreen(), {
    timeout: 10_000,
  });
  await fireEvent.press(screen.getByRole("tab", { name: "Perfil" }));
  const card = await screen.findByTestId("profile-plan");
  onPerfil?.(within(card));
  await fireEvent.press(card);
  await waitFor(() => expect(screen.getByTestId("subscription-hero")).toBeOnTheScreen());
  return screen;
}

const voided = {
  status: "expired",
  subscription: {
    id: "subscription-1",
    planName: "8 clases",
    originalClassAllowance: 8,
    remainingClassAllowance: 6,
    startsOn: "2026-10-27",
    endsOn: "2026-11-26",
  },
  voidedOn: "2026-12-04",
};

// Follow-up 331 (C3, C8): Mi plan while an observed payment holds the Plan,
// and after its sale was voided.
describe("Mi plan on hold or voided", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("labels the Plan in Perfil only and offers to regularize, without freezing (C3)", async () => {
    const screen = await openMiPlan(pausedView("awaiting_receipt"), (perfil) => {
      // Perfil's plan card never says «Activo» while the Plan is on hold.
      expect(perfil.getByText("Pago por regularizar")).toBeOnTheScreen();
      expect(perfil.queryByText("Activo")).toBeNull();
    });

    // Board C12s (follow-up 346): no label beside the name; the red line below says it.
    const hero = within(screen.getByTestId("subscription-hero"));
    expect(hero.queryByText("Pago por regularizar")).toBeNull();
    expect(hero.getByText("Mi plan")).toBeOnTheScreen();
    expect(hero.queryByText(/Activo|Por vencer|En pausa/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Reservar una clase" })).toBeNull();
    const card = within(screen.getByTestId("subscription-pause"));
    // Round 2 C12s (S9): the heading is red on the white card.
    expect(card.getByText("No pudimos confirmar tu pago")).toHaveStyle({ color: "#A04640" });
    expect(
      card.getByText(
        "El banco no muestra la transferencia. Mientras tanto no puedes reservar; tus clases reservadas siguen en pie.",
      ),
    ).toBeOnTheScreen();
    expect(screen.queryByText("Pausar plan")).toBeNull();
    expect(screen.queryByRole("button", { name: "Renovar mi plan" })).toBeNull();

    await fireEvent.press(card.getByRole("button", { name: "Regularizar mi pago" }));

    expect(await screen.findByText("Regulariza tu pago")).toBeOnTheScreen();
  });

  it("says the new receipt is in review, with nothing to send (C5)", async () => {
    const screen = await openMiPlan(pausedView("in_review"));

    const card = within(screen.getByTestId("subscription-pause"));
    expect(card.getByText("Tu pago está en revisión")).toBeOnTheScreen();
    expect(
      card.getByText(
        "Te avisamos apenas el estudio lo confirme. Hasta entonces no puedes reservar.",
      ),
    ).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Regularizar mi pago" })).toBeNull();
  });

  it("says a voided Plan's day once, under the ring (C8, round 2 C12t)", async () => {
    const screen = await openMiPlan(voided, (perfil) => {
      expect(perfil.getByText("Anulada")).toBeOnTheScreen();
      expect(
        perfil.getByText(`Compra anulada el ${formatCivilDate("2026-12-04")}`),
      ).toBeOnTheScreen();
      expect(perfil.queryByText("Plan vencido")).toBeNull();
    });

    const hero = within(screen.getByTestId("subscription-hero"));
    expect(hero.getByText("Último plan · 8 clases")).toBeOnTheScreen();
    expect(hero.queryByText("Anulada")).toBeNull();
    expect(hero.getByText(`Compra anulada el ${formatCivilDate("2026-12-04")}`)).toBeOnTheScreen();
    expect(hero.queryByText("Plan vencido")).toBeNull();
    expect(screen.getByText("Empezó")).toBeOnTheScreen();
    expect(screen.getByText(formatCivilDate("2026-10-27"))).toBeOnTheScreen();
    expect(screen.queryByText("Anulada")).toBeNull();
    expect(screen.queryByText("Venció")).toBeNull();
    expect(screen.getByRole("button", { name: "Comprar un plan" })).toBeOnTheScreen();
  });
});
