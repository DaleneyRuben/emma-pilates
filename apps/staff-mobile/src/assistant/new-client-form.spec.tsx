import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache, textVariants } from "@pilates/mobile-core";
import { ScrollView } from "react-native";

import { jsonResponse } from "../test-support";
import { assistantRoutes, openClientSearch } from "./assistant-fixtures";

jest.setTimeout(20_000);

async function openNewClient(invited = jest.fn()) {
  const screen = await openClientSearch({
    ...assistantRoutes(),
    "POST /api/v1/assistant/client-invitations": () => {
      invited();
      return jsonResponse({ status: "invited", clientId: "c", email: "a@example.com" }, 201);
    },
  });
  await fireEvent.press(screen.getByTestId("client-search-new-client"));
  await waitFor(() => expect(screen.getByLabelText("Nueva clienta")).toBeOnTheScreen());
  return screen;
}

// FIX-089 (FormB): labels above Crema fields, examples under the field and
// never in it, and on a save with data missing a Rubor summary at the top
// with each field marked by a 2 pt Rosa profundo border and a bold message.
describe("Nueva clienta form", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  // Tester OBS7: an empty save scrolls back up so «Faltan 4 datos» is in view.
  it("scrolls back to the summary on each save with data missing", async () => {
    const screen = await openNewClient();
    const scrollTo = jest.spyOn(ScrollView.prototype, "scrollTo");

    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));
    await screen.findByText("Faltan 4 datos para guardar");
    await waitFor(() => expect(scrollTo).toHaveBeenLastCalledWith({ animated: true, y: 0 }));

    scrollTo.mockClear();
    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));
    await waitFor(() => expect(scrollTo).toHaveBeenLastCalledWith({ animated: true, y: 0 }));
  });

  it("draws white fields with a 400 outline and no example under the email", async () => {
    const screen = await openNewClient();

    expect(screen.getByLabelText("Nombre")).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderColor: "#4A4A4A",
      borderWidth: 1,
    });
    expect(screen.queryByPlaceholderText("correo@ejemplo.com")).toBeNull();
    // E-C05: no «Ej.: …» hint.
    expect(screen.queryByText(/^Ej\.:/)).toBeNull();
  });

  // Walkthrough n.º 6: «Crear cuenta» ends the form and scrolls with it.
  it("keeps «Crear cuenta» and its note at the end of the form", async () => {
    const screen = await openNewClient();
    const end = screen.getByTestId("new-client-end");

    expect(within(end).getByTestId("new-client-submit")).toBeOnTheScreen();
    // STA-018: as wide as the fields over it, with no card around it.
    expect(end).not.toHaveStyle({ borderWidth: 1 });
    expect(end).not.toHaveStyle({ padding: 16 });
    expect(
      within(end).getByText("Le enviaremos un enlace de activación al correo. Vence en 7 días."),
    ).toBeOnTheScreen();
  });

  it("sums up what is missing at the top and marks each field on save", async () => {
    const invited = jest.fn();
    const screen = await openNewClient(invited);

    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(await screen.findByText("Faltan 4 datos para guardar")).toBeOnTheScreen();
    expect(
      screen.getByText("Nombre · Correo electrónico · Celular · ¿Cómo nos conoció?"),
    ).toBeOnTheScreen();
    expect(screen.getByTestId("form-error-summary")).toHaveStyle({ borderColor: "#A04640" });
    for (const label of ["Nombre", "Correo electrónico"]) {
      expect(screen.getByLabelText(label)).toHaveStyle({
        borderColor: "#A04640",
        borderWidth: 2,
      });
    }
    // Audit SB-12 (E-C06): the channel tiles take the same Destructivo ring.
    expect(screen.getByTestId("acquisition-channel-instagram")).toHaveStyle({
      borderColor: "#A04640",
      borderWidth: 2,
    });
    // Follow-up 285: a field's error is a secundario line under it.
    expect(screen.getByText("Escribe el nombre.")).toHaveStyle(textVariants.secundario);
    expect(invited).not.toHaveBeenCalled();

    await fireEvent.changeText(screen.getByLabelText("Nombre"), "Ana Nueva");
    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));
    expect(await screen.findByText("Faltan 3 datos para guardar")).toBeOnTheScreen();

    // OQ-3 (a), E-C06: with one or two wrong fields only the fields say it.
    await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "ana@example.com");
    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));
    await waitFor(() => expect(screen.queryByTestId("form-error-summary")).toBeNull());
    expect(screen.getByText("Escribe su celular.")).toBeOnTheScreen();
  });
});
