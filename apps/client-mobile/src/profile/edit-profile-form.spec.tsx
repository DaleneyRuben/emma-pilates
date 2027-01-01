import { cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { AccessibilityInfo, ScrollView, View } from "react-native";

import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";
import { openProfile, profile, readRoutes } from "./profile-test-support";

// FormB (FIX-089): saving with fields missing or wrong marks each field with
// its own message. Owner, 2027-01-01: no box at the top; the form goes to the
// first field in red.
/** Every block can be measured, in the order the fields stand. */
function measureInOrder() {
  let y = 0;
  jest
    .spyOn(ScrollView.prototype, "getNativeScrollRef")
    .mockReturnValue({} as ReturnType<ScrollView["getNativeScrollRef"]>);
  jest.spyOn(View.prototype, "measureLayout").mockImplementation((_frame, onSuccess) => {
    onSuccess(0, (y += 100), 358, 90);
  });
  return jest
    .spyOn(AccessibilityInfo, "announceForAccessibilityWithOptions")
    .mockImplementation(() => undefined);
}

describe("Editar perfil, FormB", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  it("marks each wrong field and does not save", async () => {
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

    await fireEvent.changeText(screen.getByLabelText("Nombre"), " ");
    await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "sofia@");
    await fireEvent.press(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(await screen.findByText("Escribe tu nombre.")).toBeOnTheScreen();
    expect(screen.getByLabelText("Nombre")).toHaveStyle({ borderWidth: 2 });
    expect(saved).not.toHaveBeenCalled();
  });

  it("goes to the first of three wrong fields, with no box at the top", async () => {
    const announce = measureInOrder();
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

    await waitFor(() =>
      expect(announce).toHaveBeenCalledWith("Escribe tu nombre.", { queue: true }),
    );
    expect(announce).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/Faltan? \d/)).toBeNull();
  });
});
