import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import { openPendingClient, pendingClientRoutes } from "./pending-client-fixtures";

jest.setTimeout(20_000);

// Decision 7: on a tablet the search stands beside her file, so what changes in one shows in the other.
describe("the client list beside a pending client's file", () => {
  beforeEach(() => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
  });

  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("no longer holds her once her invitation is cancelled", async () => {
    const screen = await openPendingClient(pendingClientRoutes());
    await fireEvent.press(screen.getByRole("button", { name: "Más opciones de la invitación" }));
    await fireEvent.press(await screen.findByRole("button", { name: /^Cancelar invitación/ }));
    await fireEvent.press(await screen.findByRole("button", { name: "Sí, cancelar invitación" }));

    await waitFor(() => expect(screen.queryByTestId("client-result-client-new")).toBeNull());
  });

  it("shows her new address once it is changed", async () => {
    const screen = await openPendingClient(pendingClientRoutes());
    const row = () => within(screen.getByTestId("client-result-client-new"));
    expect(row().getByText(/marta@example\.com/)).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Más opciones de la invitación" }));
    await fireEvent.press(await screen.findByRole("button", { name: /^Cambiar correo/ }));
    await fireEvent.changeText(await screen.findByLabelText("Nuevo correo"), "nueva@example.com");
    await fireEvent.press(screen.getByRole("button", { name: "Guardar correo" }));

    await waitFor(() => expect(row().getByText(/nueva@example\.com/)).toBeOnTheScreen());
  });
});
