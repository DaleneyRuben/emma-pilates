import { cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { assistantRoutes, openClientSearch } from "./assistant-fixtures";
import { openPendingClient, pendingClientRoutes } from "./pending-client-fixtures";

jest.setTimeout(20_000);

type Screen = Awaited<ReturnType<typeof openClientSearch>>;
const refused = () => jsonResponse({ code: "invalid_request", status: 400 }, 400);

async function submitNewClient(screen: Screen, email: string, name = "Ana Nueva") {
  await fireEvent.press(screen.getByTestId("client-search-new-client"));
  await waitFor(() => expect(screen.getByLabelText("Nueva clienta")).toBeOnTheScreen());
  await fireEvent.changeText(screen.getByLabelText("Nombre"), name);
  await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), email);
  await fireEvent.changeText(screen.getByLabelText("Celular"), "70000001");
  await fireEvent.press(screen.getByRole("radio", { name: "Instagram" }));
  await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));
}

// E-C06, E-C06a: an address the server does not take is wrong, not a failure to try again.
describe("an email address the server refuses", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  const refusing = () => ({
    ...assistantRoutes(),
    "POST /api/v1/assistant/client-invitations": refused,
  });

  it.each(["ana..lopez@gmail.com", "peña@gmail.com", "ana@gmail.c"])(
    "marks the field of a new client with %s until it is changed",
    async (email) => {
      const screen = await openClientSearch(refusing());
      await submitNewClient(screen, email);

      expect(await screen.findByText("Escribe un correo válido.")).toBeOnTheScreen();
      expect(screen.queryByText("No pudimos crear la cuenta. Inténtalo de nuevo.")).toBeNull();

      await fireEvent.changeText(
        screen.getByLabelText("Correo electrónico"),
        "ana.lopez@gmail.com",
      );
      expect(screen.queryByText("Escribe un correo válido.")).toBeNull();
    },
  );

  it("does not blame the address when the name is longer than the server takes", async () => {
    const screen = await openClientSearch(refusing());
    await submitNewClient(screen, "ana@example.com", "a".repeat(121));

    expect(
      await screen.findByText("No pudimos crear la cuenta. Inténtalo de nuevo."),
    ).toBeOnTheScreen();
    expect(screen.queryByText("Escribe un correo válido.")).toBeNull();
  });

  it("says it when changing the address of a pending client", async () => {
    const screen = await openPendingClient(
      pendingClientRoutes({
        "POST /api/v1/assistant/client-invitations/client-new/email-corrections": refused,
      }),
    );
    await fireEvent.press(screen.getByRole("button", { name: "Más opciones de la invitación" }));
    await fireEvent.press(await screen.findByRole("button", { name: /^Cambiar correo/ }));
    await fireEvent.changeText(await screen.findByLabelText("Nuevo correo"), "ana..l@gmail.com");
    await fireEvent.press(screen.getByRole("button", { name: "Guardar correo" }));

    expect(await screen.findByText("Escribe un correo válido.")).toBeOnTheScreen();
    expect(screen.queryByText("No pudimos cambiar el correo. Inténtalo de nuevo.")).toBeNull();
  });
});
