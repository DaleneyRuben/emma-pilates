import { cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache, SessionUnreachableError } from "@pilates/mobile-core";

import App from "../App";
import { createStaffRuntime, routeFetcher } from "./test-support";

jest.setTimeout(20_000);

// Owner, 2026-12-22: both apps open on the same state when the server cannot be reached.
describe("a launch the server cannot answer", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("says it could not connect, with a title, and asks again on «Reintentar»", async () => {
    const runtime = createStaffRuntime(routeFetcher({}));
    runtime.sessionManager.restore = jest
      .fn()
      .mockRejectedValueOnce(new SessionUnreachableError())
      .mockReturnValueOnce(new Promise(() => undefined));
    const screen = await render(<App runtime={runtime} />);

    expect(await screen.findByRole("header", { name: "No pudimos conectarnos" })).toBeOnTheScreen();
    expect(screen.getByText("Revisa tu conexión e inténtalo de nuevo.")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Reintentar" }));
    await waitFor(() => expect(screen.queryByText("No pudimos conectarnos")).toBeNull());
    expect(runtime.sessionManager.restore).toHaveBeenCalledTimes(2);
  });
});
