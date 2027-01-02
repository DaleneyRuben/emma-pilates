import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache, textVariants } from "@pilates/mobile-core";
import { measureInOrder } from "@pilates/mobile-core/measure-test-support";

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
// never in it, and on a save with data missing each field marked by a 2 pt
// border and its message.
describe("Nueva clienta form", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  // Tester OBS7, owner 2027-01-01: each save goes to the first field in red.
  it("goes to the first field in red on each save with data missing", async () => {
    const announce = measureInOrder();
    const screen = await openNewClient();

    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));
    await waitFor(() =>
      expect(announce).toHaveBeenLastCalledWith("Escribe el nombre.", { queue: true }),
    );

    await fireEvent.changeText(screen.getByLabelText("Nombre"), "Ana Nueva");
    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));
    await waitFor(() =>
      expect(announce).toHaveBeenLastCalledWith("Escribe un correo válido.", { queue: true }),
    );
    expect(announce).toHaveBeenCalledTimes(2);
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

  it("marks each missing field on save, with no summary at the top", async () => {
    const invited = jest.fn();
    const screen = await openNewClient(invited);

    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(await screen.findByText("Escribe el nombre.")).toBeOnTheScreen();
    expect(screen.queryByText(/Faltan? \d/)).toBeNull();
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
  });
});
