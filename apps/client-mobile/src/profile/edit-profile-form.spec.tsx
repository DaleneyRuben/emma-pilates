import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";
import { openProfile, profile, readRoutes } from "./profile-test-support";

// FormB (FIX-089): saving with fields missing or wrong marks each field with
// its own message. Round 2 (C22b, OQ-3): the box at the top lists them only
// when three or more are wrong.
describe("Editar perfil, FormB", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("marks two wrong fields without the box at the top", async () => {
    const saved = jest.fn();
    const screen = await openProfile(
      createClientRuntime(
        routeFetcher({
          ...readRoutes,
          "/api/v1/accounts/current/email-change": () => jsonResponse({ pending: null }),
          "PATCH /api/v1/clients/current": () => {
            saved();
            return jsonResponse(profile);
          },
        }),
      ),
    );
    await fireEvent.press(screen.getByRole("button", { name: "Editar" }));
    await waitFor(() => expect(screen.getByLabelText("Nombre")).toBeOnTheScreen());
    expect(screen.queryByTestId("form-error-summary")).toBeNull();

    await fireEvent.changeText(screen.getByLabelText("Nombre"), " ");
    await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "sofia@");
    await fireEvent.press(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(await screen.findByText("Escribe tu nombre.")).toBeOnTheScreen();
    expect(screen.queryByTestId("form-error-summary")).toBeNull();
    expect(screen.getByLabelText("Nombre")).toHaveStyle({ borderWidth: 2 });
    expect(saved).not.toHaveBeenCalled();
  });

  it("lists three wrong fields in the box at the top", async () => {
    const screen = await openProfile(
      createClientRuntime(
        routeFetcher({
          ...readRoutes,
          "/api/v1/accounts/current/email-change": () => jsonResponse({ pending: null }),
        }),
      ),
    );
    await fireEvent.press(screen.getByRole("button", { name: "Editar" }));
    await waitFor(() => expect(screen.getByLabelText("Nombre")).toBeOnTheScreen());

    await fireEvent.changeText(screen.getByLabelText("Nombre"), " ");
    await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "sofia@");
    await fireEvent.changeText(screen.getByLabelText("Celular"), "");
    await fireEvent.press(screen.getByRole("button", { name: "Guardar cambios" }));

    const summary = await screen.findByTestId("form-error-summary");
    expect(within(summary).getByText("Faltan 3 datos para guardar")).toBeOnTheScreen();
    expect(within(summary).getByText("Nombre · Correo electrónico · Celular")).toBeOnTheScreen();
    expect(summary).toHaveStyle({ borderColor: "#A04640" });
  });
});
