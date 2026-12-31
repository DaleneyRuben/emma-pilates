import { clearMobileQueryCache } from "@pilates/mobile-core";
import { cleanup, fireEvent, waitFor } from "@testing-library/react-native";

import { jsonResponse } from "../test-support";
import { assistantRoutes, invitation, lucia, openLucia, overview } from "./assistant-fixtures";

jest.setTimeout(20_000);

const wrong = "lucia@gmial.com";
const right = "lucia@gmail.com";
const path = "/api/v1/assistant/client-invitations/client-lucia";

/** Lucía's account waits for its activation; only `wrong` bounces. */
const pendingLucia = (email = wrong) => {
  let current = email;
  const client = () => ({ ...lucia, email: current, accountStatus: "pending" });
  const pending = () => ({ ...invitation, clientId: lucia.id, email: current });
  return {
    ...assistantRoutes(),
    "/api/v1/assistant/clients?query=luc": () => jsonResponse([client()]),
    "/api/v1/assistant/clients/client-lucia": () => jsonResponse({ ...overview, client: client() }),
    [path]: () => jsonResponse(pending()),
    [`${path}/email-delivery`]: () =>
      jsonResponse({ clientId: lucia.id, email: current, bounced: current === wrong }),
    [`POST ${path}/email-corrections`]: () => {
      current = right;
      return jsonResponse(pending());
    },
  };
};

describe("an activation email that bounced", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  // Audit V09-3 (board E-C12 with «El correo rebotó»).
  it("says so and offers to change the address, not to send the link again", async () => {
    const screen = await openLucia(pendingLucia());

    expect(await screen.findByText("El correo rebotó")).toBeOnTheScreen();
    expect(screen.getByText("lucia@gmial.com no existe. Confírmalo con Lucía.")).toBeOnTheScreen();
    expect(screen.queryByText("Cuenta pendiente de activación")).toBeNull();
    expect(screen.queryByRole("button", { name: "Reenviar enlace" })).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Cambiar correo" }));
    await fireEvent.changeText(screen.getByLabelText("Nuevo correo"), right);
    await fireEvent.press(screen.getByRole("button", { name: "Guardar correo" }));

    expect(await screen.findByText("Cuenta pendiente de activación")).toBeOnTheScreen();
    expect(screen.getByText("Enviamos el enlace de activación al nuevo correo.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Reenviar enlace" })).toBeOnTheScreen();
  });

  it("keeps «Reenviar enlace» while nothing bounced", async () => {
    const screen = await openLucia(pendingLucia(right));

    await waitFor(() =>
      expect(screen.getByText("Cuenta pendiente de activación")).toBeOnTheScreen(),
    );
    expect(screen.getByRole("button", { name: "Reenviar enlace" })).toBeOnTheScreen();
    expect(screen.queryByText("El correo rebotó")).toBeNull();
  });
});
