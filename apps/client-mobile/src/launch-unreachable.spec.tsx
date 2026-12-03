import { cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache, SessionUnreachableError } from "@pilates/mobile-core";

import App from "../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "./test-support";

jest.setTimeout(20_000);

// Audit rows 35–36 (C02i2): with the server hung or gone at launch the app
// says it could not connect, with «Reintentar», instead of the logo forever
// or Login; the saved session enters once the server answers.
describe("a launch the server cannot answer", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("says it could not connect and enters on «Reintentar»", async () => {
    const runtime = createClientRuntime(
      routeFetcher({ "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }) }),
    );
    runtime.sessionManager.restore = jest
      .fn()
      .mockRejectedValueOnce(new SessionUnreachableError())
      .mockResolvedValueOnce({ accountId: "account-1", role: "client" });
    const screen = await render(<App runtime={runtime} />);

    expect(
      await screen.findByText("No pudimos conectarnos. Revisa tu conexión e inténtalo de nuevo."),
    ).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Iniciar sesión" })).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Reintentar" }));
    await waitFor(() =>
      expect(
        screen.queryByText("No pudimos conectarnos. Revisa tu conexión e inténtalo de nuevo."),
      ).toBeNull(),
    );
    expect(runtime.sessionManager.restore).toHaveBeenCalledTimes(2);
  });

  // Review of #437: the splash is gone by then, so the retry says it is
  // connecting instead of drawing a blank screen.
  it("says it is connecting while «Reintentar» waits for the server", async () => {
    const runtime = createClientRuntime(
      routeFetcher({ "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }) }),
    );
    runtime.sessionManager.restore = jest
      .fn()
      .mockRejectedValueOnce(new SessionUnreachableError())
      .mockReturnValueOnce(new Promise(() => undefined));
    const screen = await render(<App runtime={runtime} />);

    await fireEvent.press(await screen.findByRole("button", { name: "Reintentar" }));
    expect(await screen.findByLabelText("Conectando con el estudio")).toBeOnTheScreen();
  });
});
