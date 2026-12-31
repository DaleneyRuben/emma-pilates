import { act, cleanup, fireEvent, render } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../App";
import { profile, subscription } from "./booking/session-detail-test-support";
import { createClientRuntime, jsonResponse, routeFetcher } from "./test-support";

jest.setTimeout(30_000);

const strip = "Sin conexión. Mostrando lo último guardado.";
type Server = "answers" | "fails" | "silent";

/** Inicio, read and saved, over a server that can stop answering. */
async function openHome() {
  const server = { now: "answers" as Server };
  const routes = {
    "/api/v1/clients/current": () => jsonResponse(profile),
    "/api/v1/clients/current/subscription": () => jsonResponse(subscription(5)),
    "/api/v1/bookings": () => jsonResponse([]),
  };
  const fetcher = routeFetcher(
    Object.fromEntries(
      Object.entries(routes).map(([path, answer]) => [
        path,
        () => {
          if (server.now === "silent") throw new TypeError("Network request failed");
          return server.now === "fails" ? jsonResponse({}, 500) : answer();
        },
      ]),
    ),
  );
  const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
  await screen.findByText("Hola, Lucía", {}, { timeout: 10_000 });
  return { screen, server };
}
type Screen = Awaited<ReturnType<typeof openHome>>["screen"];

const settle = () => act(async () => new Promise((done) => setTimeout(done, 100)));
const openPlan = async (screen: Screen) => {
  await fireEvent.press(screen.getByTestId("home-plan-card"));
  await settle();
};
const backToProfile = async (screen: Screen) => {
  await fireEvent.press(screen.getByRole("tab", { name: /^Mis reservas/ }));
  await fireEvent.press(screen.getByRole("tab", { name: /^Perfil/ }));
  await settle();
};

// ADR-0035 (V11-13): her Plan and her own profile stay on screen, under the
// strip that says so, while the server does not answer.
describe("what was saved, while the server does not answer", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("keeps Mi plan", async () => {
    const { screen, server } = await openHome();
    server.now = "silent";
    await openPlan(screen);

    expect(screen.getAllByText(strip).length).toBeGreaterThan(0);
    expect(screen.getByTestId("subscription-hero")).toBeOnTheScreen();
    expect(screen.queryByText("No pudimos cargar tu plan.")).toBeNull();
  });

  it("keeps Perfil", async () => {
    const { screen, server } = await openHome();
    await fireEvent.press(screen.getByRole("tab", { name: "Perfil" }));
    await screen.findByText(profile.email);
    server.now = "silent";
    await backToProfile(screen);

    expect(screen.getAllByText(strip).length).toBeGreaterThan(0);
    expect(screen.getByText(profile.email)).toBeOnTheScreen();
    expect(screen.queryByText("No pudimos cargar tu perfil.")).toBeNull();
  });

  // Audit 1.7.0, cause A: an answer that is an error is not a lost connection.
  it("still says it could not load when the server answers with an error", async () => {
    const { screen, server } = await openHome();
    server.now = "fails";
    await openPlan(screen);

    expect(screen.getByText("No pudimos cargar tu plan.")).toBeOnTheScreen();
    expect(screen.queryByText(strip)).toBeNull();
  });
});
