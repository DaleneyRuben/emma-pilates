import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../App";
import { openDetail, profile, subscription } from "./booking/session-detail-test-support";
import { createClientRuntime, jsonResponse, routeFetcher } from "./test-support";

jest.setTimeout(30_000);

const down = () => jsonResponse({ code: "unexpected_error", status: 500 }, 500);
const noPlan = () => jsonResponse({ status: "none", subscription: null });

const openHome = (routes: Parameters<typeof routeFetcher>[0]) =>
  render(
    <App
      runtime={createClientRuntime(
        routeFetcher({
          "/api/v1/clients/current": () => jsonResponse(profile),
          "/api/v1/clients/current/subscription": () => jsonResponse(subscription(5)),
          ...routes,
        }),
      )}
    />,
  );

// Audit 1.7.0, common cause A: a server failure read as «there is nothing».
describe("a read the server failed to answer", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("does not send a Client with a Plan to buy one from the class detail", async () => {
    let broken = true;
    await openDetail({
      "/api/v1/clients/current/subscription": () =>
        broken ? down() : jsonResponse(subscription(5)),
    });

    expect(await screen.findByText("No pudimos cargar tu plan.")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Ver planes" })).toBeNull();

    broken = false;
    await fireEvent.press(screen.getByRole("button", { name: "Reintentar" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Reservar esta clase" })).toBeEnabled(),
    );
  });

  it("does not offer a Plan on the class detail while her payment is unread", async () => {
    await openDetail({
      "/api/v1/clients/current/subscription": noPlan,
      "/api/v1/payments/current": down,
    });

    expect(await screen.findByText("No pudimos cargar tu plan.")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Ver planes" })).toBeNull();
  });

  it("does not invite to buy on Inicio while her payment is unread, and recovers", async () => {
    let broken = true;
    await openHome({
      "/api/v1/clients/current/subscription": noPlan,
      "/api/v1/payments/current": () =>
        broken ? down() : jsonResponse({ code: "not_found", status: 404 }, 404),
    });

    expect(await screen.findByText("No pudimos cargar tu inicio.")).toBeOnTheScreen();

    broken = false;
    await fireEvent.press(screen.getByRole("button", { name: "Reintentar" }));
    await waitFor(() => expect(screen.queryByText("No pudimos cargar tu inicio.")).toBeNull());
  });

  it("says on Inicio that her bookings could not be read, with her Plan still there", async () => {
    await openHome({ "/api/v1/bookings": down });

    expect(await screen.findByText("No pudimos cargar tus reservas.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: /^Mi plan/ })).toBeOnTheScreen();
  });

  it("does not say she needs a Plan for an Evaluation when nothing could be read", async () => {
    let broken = false;
    await openHome({
      "/api/v1/clients/current/subscription": () =>
        broken ? down() : jsonResponse(subscription(5)),
      "/api/v1/evaluations?scope=upcoming": () => jsonResponse({ items: [] }),
      "/api/v1/evaluations?scope=past": () => jsonResponse({ items: [] }),
      "/api/v1/evaluation-slots": down,
    });
    const tile = await screen.findByRole("button", { name: /^Evaluación nutricional/ });
    broken = true;
    clearMobileQueryCache();
    await fireEvent.press(tile);
    expect(
      await screen.findByText("No pudimos cargar los horarios de evaluación."),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/Necesitas un plan activo/)).toBeNull();
  });
});
