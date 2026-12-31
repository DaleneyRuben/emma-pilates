import { act, cleanup, fireEvent, render } from "@testing-library/react-native";
import { ApiReadError, clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../../App";
import { createStaffRuntime, routeFetcher } from "../../test-support";
import { homeRoutes } from "../salaries/salaries-test-support";

jest.setTimeout(20_000);

const strip = "Sin conexión. Mostrando lo último guardado.";
const failure = "No pudimos cargar los pagos pendientes.";
const settle = () => act(async () => new Promise((done) => setTimeout(done, 300)));

/** Inicio already read; she leaves it and comes back once every read ends in `error`. */
async function comeBackWith(error: Error) {
  let answers = true;
  const routes = Object.fromEntries(
    Object.entries(homeRoutes()).map(([path, route]) => [
      path,
      (init?: RequestInit) => {
        if (!answers) throw error;
        return route(init);
      },
    ]),
  );
  const screen = await render(
    <App runtime={createStaffRuntime(routeFetcher(routes), "administrator")} />,
  );
  await screen.findByTestId("administrator-home-salaries");
  answers = false;
  await fireEvent.press(screen.getByTestId("tab-profile"));
  await settle();
  await fireEvent.press(screen.getAllByRole("tab", { name: /^Inicio/ })[0]!);
  await settle();
  return screen;
}

// ADR-0035, E-D01l: with no connection, what was saved stays under the strip.
describe("the Administrator's Inicio when the server does not answer", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("keeps its payments and boxes under the strip", async () => {
    const screen = await comeBackWith(new TypeError("Network request failed"));
    expect(screen.getAllByText(strip)[0]).toBeOnTheScreen();
    expect(screen.getByTestId("administrator-home-salaries")).toBeOnTheScreen();
    expect(screen.queryByText(failure)).toBeNull();
  });

  it("says that it could not load when the server answers badly", async () => {
    const screen = await comeBackWith(new ApiReadError(500, "internal_error"));
    expect(screen.getByText(failure)).toBeOnTheScreen();
  });
});
