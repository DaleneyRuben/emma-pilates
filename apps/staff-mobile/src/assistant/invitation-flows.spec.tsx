import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { measureInOrder } from "@pilates/mobile-core/measure-test-support";

import { jsonResponse } from "../test-support";
import { assistantRoutes, invitation, newClient, openClientSearch } from "./assistant-fixtures";

jest.setTimeout(20_000);

const limited = (code: string, retryAfter: number) =>
  new Response(JSON.stringify({ code, status: 429 }), {
    headers: {
      "Content-Type": "application/problem+json",
      "Retry-After": String(retryAfter),
    },
    status: 429,
  });

const overviewRoutes = (pending = invitation) => ({
  "/api/v1/assistant/clients/client-new": () =>
    jsonResponse({
      client: newClient,
      subscription: { status: "none", subscription: null },
      nextBooking: null,
      recentHistory: [],
      creditAvailableCentavos: 0,
    }),
  "/api/v1/assistant/client-invitations/client-new": () => jsonResponse(pending),
});

async function submitNewClient(screen: Awaited<ReturnType<typeof openClientSearch>>) {
  await fireEvent.press(screen.getByTestId("client-search-new-client"));
  await waitFor(() => {
    expect(screen.getByLabelText("Nueva clienta")).toBeOnTheScreen();
  });
  await fireEvent.changeText(screen.getByLabelText("Nombre"), "Ana Nueva");
  await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "ana@example.com");
  await fireEvent.changeText(screen.getByLabelText("Celular"), "70000001");
  await fireEvent.press(screen.getByRole("radio", { name: "Instagram" }));
  await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));
}

describe("Assistant invitations (S05, S06)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("offers a self-registered Client a new verification link instead of sending one", async () => {
    const sent = jest.fn();
    const screen = await openClientSearch({
      ...assistantRoutes(),
      ...overviewRoutes(),
      "POST /api/v1/assistant/client-invitations": () =>
        jsonResponse(
          {
            status: "verification_pending",
            clientId: "client-new",
            email: "ana@example.com",
          },
          201,
        ),
      "POST /api/v1/assistant/client-invitations/client-new/verification-emails": () => {
        sent();
        return jsonResponse({ clientId: "client-new", email: "ana@example.com" }, 202);
      },
    });

    await submitNewClient(screen);

    expect(
      await screen.findByText("Este correo ya se registró desde la app y espera verificación."),
    ).toBeOnTheScreen();
    // E-C07: one sentence, no paragraph about the older links.
    expect(screen.queryByText(/Puedes enviarle un enlace/)).toBeNull();
    expect(sent).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole("button", { name: "Enviar enlace de verificación" }));

    expect(await screen.findByText("Enviamos un enlace de verificación nuevo.")).toBeOnTheScreen();
    expect(sent).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole("button", { name: "Ver clienta" }));
    expect(await screen.findByLabelText("Ana Nueva")).toBeOnTheScreen();
  });

  it("offers S05's verification link on S06 for a Client who registered herself", async () => {
    const sent = jest.fn();
    const screen = await openClientSearch({
      ...assistantRoutes(),
      ...overviewRoutes(),
      "/api/v1/assistant/client-invitations/client-new": () =>
        new Response(JSON.stringify({ code: "client_verification_pending", status: 404 }), {
          headers: { "Content-Type": "application/problem+json" },
          status: 404,
        }),
      "POST /api/v1/assistant/client-invitations": () =>
        jsonResponse(
          { status: "verification_pending", clientId: "client-new", email: "ana@example.com" },
          201,
        ),
      "POST /api/v1/assistant/client-invitations/client-new/verification-emails": () => {
        sent();
        return jsonResponse({ clientId: "client-new", email: "ana@example.com" }, 202);
      },
    });

    await submitNewClient(screen);
    await fireEvent.press(await screen.findByRole("button", { name: "Ver clienta" }));

    expect(await screen.findByLabelText("Ana Nueva")).toBeOnTheScreen();
    expect(
      await screen.findByText("Este correo ya se registró desde la app y espera verificación."),
    ).toBeOnTheScreen();
    expect(screen.queryByText("Cuenta pendiente de activación")).toBeNull();
    expect(screen.queryByRole("button", { name: "Reenviar enlace" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Ver clienta" })).toBeNull();
    // E-C12a: on the ficha the notice drops the email line; the header has it.
    expect(within(screen.getByTestId("pending-card")).queryByText("ana@example.com")).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Enviar enlace de verificación" }));

    expect(await screen.findByText("Enviamos un enlace de verificación nuevo.")).toBeOnTheScreen();
    expect(sent).toHaveBeenCalledTimes(1);
  });

  it("says when a limited verification link can be sent again", async () => {
    let sends = 0;
    const screen = await openClientSearch({
      ...assistantRoutes(),
      "POST /api/v1/assistant/client-invitations": () =>
        jsonResponse(
          {
            status: "verification_pending",
            clientId: "client-new",
            email: "ana@example.com",
          },
          201,
        ),
      "POST /api/v1/assistant/client-invitations/client-new/verification-emails": () =>
        (sends += 1) === 1
          ? jsonResponse({ clientId: "client-new", email: "ana@example.com" }, 202)
          : limited("email_throttled", 40),
    });

    await submitNewClient(screen);
    await fireEvent.press(
      await screen.findByRole("button", { name: "Enviar enlace de verificación" }),
    );
    await screen.findByText("Enviamos un enlace de verificación nuevo.");
    await fireEvent.press(screen.getByRole("button", { name: "Enviar enlace de verificación" }));

    expect(
      await screen.findByText("Ya enviamos un correo a esa dirección hace poco."),
    ).toBeOnTheScreen();
    expect(screen.getByText("Podrás reenviarlo en 0:40.")).toBeOnTheScreen();
    expect(screen.queryByText("Enviamos un enlace de verificación nuevo.")).not.toBeOnTheScreen();
  });

  it("says nothing changed when the email belongs to another account", async () => {
    const announce = measureInOrder();
    const screen = await openClientSearch({
      ...assistantRoutes(),
      "POST /api/v1/assistant/client-invitations": () =>
        jsonResponse({ code: "email_in_use", status: 409 }, 409),
    });

    await submitNewClient(screen);

    expect(
      await screen.findByRole("alert", {
        name: "Este correo ya pertenece a otra cuenta.",
      }),
    ).toBeOnTheScreen();
    // Owner, 2027-01-01: a refused address is a field in red like a missing one.
    await waitFor(() =>
      expect(announce).toHaveBeenCalledWith("Este correo ya pertenece a otra cuenta.", {
        queue: true,
      }),
    );
  });

  it("tells the Assistant when the same email reopened a pending invitation", async () => {
    const screen = await openClientSearch({
      ...assistantRoutes(),
      ...overviewRoutes(),
      "POST /api/v1/assistant/client-invitations": () =>
        jsonResponse(
          { status: "invitation_resent", clientId: "client-new", email: "ana@example.com" },
          201,
        ),
    });

    await submitNewClient(screen);

    expect(
      await screen.findByText("Ya estaba pendiente: le enviamos un enlace nuevo."),
    ).toBeOnTheScreen();
  });

  it("shows the server wait on a limited resend", async () => {
    const screen = await openClientSearch({
      ...assistantRoutes(),
      ...overviewRoutes(),
      "POST /api/v1/assistant/client-invitations": () =>
        jsonResponse({ status: "invited", clientId: "client-new", email: "ana@example.com" }, 201),
      "POST /api/v1/assistant/client-invitations/client-new/resends": () =>
        limited("email_throttled", 40),
    });

    await submitNewClient(screen);
    await fireEvent.press(await screen.findByRole("button", { name: "Reenviar enlace" }));

    expect(
      await screen.findByText("Ya enviamos un correo a esa dirección hace poco."),
    ).toBeOnTheScreen();
    expect(screen.getByText("Podrás reenviarlo en 0:40.")).toBeOnTheScreen();
  });

  it("explains why an invitation with Payments or Bookings cannot be cancelled", async () => {
    const screen = await openClientSearch({
      ...assistantRoutes(),
      ...overviewRoutes({ ...invitation, cancellable: false }),
      "POST /api/v1/assistant/client-invitations": () =>
        jsonResponse({ status: "invited", clientId: "client-new", email: "ana@example.com" }, 201),
    });

    await submitNewClient(screen);

    await fireEvent.press(
      await screen.findByRole("button", { name: "Más opciones de la invitación" }),
    );
    // E-C13a: only the blocked menu keeps its two detail lines.
    expect(screen.getByText("Ya tiene pagos o reservas")).toBeOnTheScreen();
    expect(screen.getByText("Anula los enlaces al correo anterior")).toBeOnTheScreen();
    const off = screen.getByRole("button", { name: /^Cancelar invitación/ });
    expect(off).toBeDisabled();
    // STA-020: it keeps the edge of the row over it, with no box of its own.
    expect(off).not.toHaveStyle({ paddingHorizontal: 12 });
    expect(off).toHaveStyle({ opacity: 0.45 });
    // Audit CD-17: the boards' 40×4 rosa 300 grabber, as on every sheet.
    expect(within(screen.getByTestId("invitation-menu")).getByTestId("sheet-grabber")).toHaveStyle({
      backgroundColor: "#D8C9BB",
      height: 5,
      width: 36,
    });
  });

  // Audit 2-100: the sheet covers the card, so what failed is said in it.
  it("says in the open sheet that the invitation was not cancelled", async () => {
    const screen = await openClientSearch({
      ...assistantRoutes(),
      ...overviewRoutes(),
      "POST /api/v1/assistant/client-invitations": () =>
        jsonResponse({ status: "invited", clientId: "client-new", email: "ana@example.com" }, 201),
      "DELETE /api/v1/assistant/client-invitations/client-new": () =>
        jsonResponse({ code: "internal_error", status: 500 }, 500),
    });
    await submitNewClient(screen);
    await fireEvent.press(
      await screen.findByRole("button", { name: "Más opciones de la invitación" }),
    );
    await fireEvent.press(await screen.findByRole("button", { name: /^Cancelar invitación/ }));
    await fireEvent.press(await screen.findByRole("button", { name: "Sí, cancelar invitación" }));

    const words = "No pudimos cancelar la invitación. Inténtalo de nuevo.";
    expect(
      await within(screen.getByTestId("cancel-invitation-sheet")).findByText(words),
    ).toBeOnTheScreen();
    expect(screen.getAllByText(words)).toHaveLength(1);
  });

  it("words a failed email change apart from an invalid address", async () => {
    const screen = await openClientSearch({
      ...assistantRoutes(),
      ...overviewRoutes(),
      "POST /api/v1/assistant/client-invitations": () =>
        jsonResponse({ status: "invited", clientId: "client-new", email: "ana@example.com" }, 201),
      "POST /api/v1/assistant/client-invitations/client-new/email-corrections": () =>
        jsonResponse({ code: "unexpected_error", status: 500 }, 500),
    });

    await submitNewClient(screen);
    await fireEvent.press(
      await screen.findByRole("button", { name: "Más opciones de la invitación" }),
    );
    // E-C13: «Invitación de Ana» with two plain rows, an X and no «Cerrar».
    const menu = screen.getByTestId("invitation-menu");
    expect(within(menu).getByText("Invitación de Ana")).toBeOnTheScreen();
    expect(screen.queryByText("Libera el correo y anula la cuenta pendiente")).toBeNull();
    expect(screen.queryByText("Anula los enlaces al correo anterior")).toBeNull();
    expect(within(menu).getAllByRole("button", { name: "Cerrar" })).toHaveLength(1);
    await fireEvent.press(screen.getByRole("button", { name: /^Cambiar correo/ }));
    await fireEvent.changeText(screen.getByLabelText("Nuevo correo"), "ana.nueva@example.com");
    await fireEvent.press(screen.getByRole("button", { name: "Guardar correo" }));

    expect(
      await screen.findByText("No pudimos cambiar el correo. Inténtalo de nuevo."),
    ).toBeOnTheScreen();

    // Audit 2-98: leaving the form leaves its error behind.
    await fireEvent.press(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByText("No pudimos cambiar el correo. Inténtalo de nuevo.")).toBeNull();
  });
});
