import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { baseRoutes } from "../payments/purchase-test-support";
import { pausedView } from "../subscription/paused-plan-test-support";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

async function openHome(view: unknown) {
  const fetcher = routeFetcher({
    ...baseRoutes(0),
    "/api/v1/clients/current/subscription": () => jsonResponse(view),
  });
  const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
  await waitFor(() => expect(screen.getByText("Accesos rápidos")).toBeOnTheScreen(), {
    timeout: 10_000,
  });
  return screen;
}

// Follow-up 331 (C2, C5): an observed payment holds the Plan; Inicio says so
// instead of the plan row and the booking button.
describe("Inicio while the Plan is on hold", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("says the Plan is on hold, why, and offers to regularize (C2)", async () => {
    const screen = await openHome(pausedView("awaiting_receipt"));

    const card = within(screen.getByTestId("home-pause-card"));
    expect(card.getByText("Tu plan está en pausa")).toBeOnTheScreen();
    expect(card.getByText("Trimestral 36 clases")).toBeOnTheScreen();
    // Round 2 (C02n): the reason, then one short line. The board's red reason
    // waits for package Z (destructivo is off the scale on the 600 card).
    expect(
      card.getByText("No pudimos confirmar tu pago: El banco no muestra la transferencia."),
    ).toBeOnTheScreen();
    expect(card.getByText("Tus clases reservadas siguen en pie.")).toBeOnTheScreen();
    expect(card.queryByText(/^Regularízalo/)).toBeNull();
    expect(card.getByText("Bs 1.862")).toBeOnTheScreen();
    expect(
      within(screen.getByRole("button", { name: "Regularizar mi pago" })).getByTestId(
        "button-icon-upload",
        { includeHiddenElements: true },
      ),
    ).toBeOnTheScreen();
    // The booking row is locked without a note (C02n), and nothing else books.
    expect(screen.getByRole("button", { name: "Reservar una clase" })).toBeDisabled();
    expect(screen.queryByText("Tu pago no se confirmó")).toBeNull();
    expect(screen.getByText("Agenda tu cita")).toBeOnTheScreen();
    expect(screen.queryByTestId("home-book")).toBeNull();
    expect(screen.queryByRole("button", { name: /^Mi plan, / })).toBeNull();
  });

  it("opens Regulariza tu pago from the button", async () => {
    const screen = await openHome(pausedView("awaiting_receipt"));

    await fireEvent.press(screen.getByRole("button", { name: "Regularizar mi pago" }));

    expect(await screen.findByText("Regulariza tu pago")).toBeOnTheScreen();
  });

  it("keeps offering to regularize after a refused receipt", async () => {
    const screen = await openHome(pausedView("rejected", {}, "El comprobante no se lee."));

    expect(screen.getByText("Tu plan está en pausa")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Regularizar mi pago" })).toBeOnTheScreen();
  });

  it("says the new receipt is in review and the Plan still on hold (C5)", async () => {
    const screen = await openHome(pausedView("in_review"));

    const card = within(screen.getByTestId("home-pause-card"));
    expect(card.getByText("Tu pago está en revisión")).toBeOnTheScreen();
    expect(card.getByText("Trimestral 36 clases")).toBeOnTheScreen();
    // Round 2 (C02n2): one line, and no lock note repeating the eyebrow.
    expect(
      card.getByText("Tu plan sigue en pausa hasta que el estudio lo confirme."),
    ).toBeOnTheScreen();
    expect(screen.getAllByText("Tu pago está en revisión")).toHaveLength(1);
    expect(card.getByText("Bs 1.862")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Regularizar mi pago" })).toBeNull();
    expect(screen.getByRole("button", { name: "Reservar una clase" })).toBeDisabled();

    await fireEvent.press(screen.getByRole("link", { name: "Ver estado del pago" }));

    expect(await screen.findByRole("header", { name: "Mi plan" })).toBeOnTheScreen();
  });
});
