import { cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache, colors } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { assistantRoutes, invitation, newClient, openClientSearch } from "./assistant-fixtures";

jest.setTimeout(20_000);

const recipientLimit =
  "Ya enviamos un correo a esa dirección hace poco. El enlace vigente sigue sirviendo.";

const limited = (code: string, retryAfter: number) =>
  new Response(JSON.stringify({ code, status: 429 }), {
    headers: {
      "Content-Type": "application/problem+json",
      "Retry-After": String(retryAfter),
    },
    status: 429,
  });

const overviewRoutes = {
  "/api/v1/assistant/clients/client-new": () =>
    jsonResponse({
      client: newClient,
      subscription: { status: "none", subscription: null },
      nextBooking: null,
      recentHistory: [],
      creditAvailableCentavos: 0,
    }),
  "/api/v1/assistant/client-invitations/client-new": () => jsonResponse(invitation),
};

const createdAs = (status: "invited" | "verification_pending") => () =>
  jsonResponse({ status, clientId: "client-new", email: "ana@example.com" }, 201);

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

const expectCardNotice = (screen: Awaited<ReturnType<typeof openClientSearch>>, wait: string) => {
  expect(screen.getByTestId("wait-notice")).toHaveStyle({
    backgroundColor: colors.card,
  });
  expect(
    screen.getByTestId("wait-notice-clock", { includeHiddenElements: true }),
  ).toBeOnTheScreen();
  expect(screen.getByText(wait)).toBeOnTheScreen();
};

describe("S06's pending cards under an email limit (MOB-037)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("draws «Reenvío limitado» as the clock notice in the invitation card", async () => {
    const screen = await openClientSearch({
      ...assistantRoutes(),
      ...overviewRoutes,
      "POST /api/v1/assistant/client-invitations": createdAs("invited"),
      "POST /api/v1/assistant/client-invitations/client-new/resends": () =>
        limited("email_throttled", 40),
    });

    await submitNewClient(screen);
    await fireEvent.press(await screen.findByRole("button", { name: "Reenviar enlace" }));

    expect(await screen.findByRole("alert", { name: recipientLimit })).toBeOnTheScreen();
    expectCardNotice(screen, "Podrás reenviarlo en 0:40.");
    const resend = screen.getByRole("button", { name: "Reenviar enlace" });
    expect(resend).toBeDisabled();
    expect(resend).toHaveStyle({ backgroundColor: colors.card, borderStyle: "dashed" });
  });

  it("draws «Verificación limitada» on S06 as the card's clock notice with a 44 pt outline button", async () => {
    const screen = await openClientSearch({
      ...assistantRoutes(),
      ...overviewRoutes,
      "/api/v1/assistant/client-invitations/client-new": () =>
        new Response(JSON.stringify({ code: "client_verification_pending", status: 404 }), {
          headers: { "Content-Type": "application/problem+json" },
          status: 404,
        }),
      "POST /api/v1/assistant/client-invitations": createdAs("verification_pending"),
      "POST /api/v1/assistant/client-invitations/client-new/verification-emails": () =>
        limited("email_throttled", 40),
    });

    await submitNewClient(screen);
    await fireEvent.press(await screen.findByRole("button", { name: "Ver clienta" }));
    await screen.findByLabelText("Ana Nueva");
    const send = await screen.findByRole("button", {
      name: "Enviar enlace de verificación",
    });
    // Audit SB-11 (E-C12a): inside the card the offer is a 44 pt outline.
    expect(send).toHaveStyle({
      backgroundColor: colors.card,
      borderColor: colors.primary,
      borderWidth: 1.5,
      minHeight: 44,
    });
    await fireEvent.press(send);

    expect(await screen.findByRole("alert", { name: recipientLimit })).toBeOnTheScreen();
    expectCardNotice(screen, "Podrás reenviarlo en 0:40.");
    expect(screen.getByRole("button", { name: "Enviar enlace de verificación" })).toBeDisabled();
  });

  it("keeps S05's verification offer with the card's white ruled notice and full button", async () => {
    const screen = await openClientSearch({
      ...assistantRoutes(),
      "POST /api/v1/assistant/client-invitations": createdAs("verification_pending"),
      "POST /api/v1/assistant/client-invitations/client-new/verification-emails": () =>
        limited("email_throttled", 40),
    });

    await submitNewClient(screen);
    const send = await screen.findByRole("button", {
      name: "Enviar enlace de verificación",
    });
    expect(send).toHaveStyle({ minHeight: 52 });
    await fireEvent.press(send);

    expect(await screen.findByRole("alert", { name: recipientLimit })).toBeOnTheScreen();
    // E-C07c: inside S05's white card the aviso is white, ruled in 400.
    expect(screen.getByTestId("wait-notice")).toHaveStyle({
      backgroundColor: colors.card,
      borderColor: colors.borderStrong,
      borderRadius: 14,
    });
    expect(screen.getByText("Podrás reenviarlo en 0:40.")).toBeOnTheScreen();
  });

  it("draws the Account limit on the card's white box too", async () => {
    const screen = await openClientSearch({
      ...assistantRoutes(),
      ...overviewRoutes,
      "POST /api/v1/assistant/client-invitations": createdAs("invited"),
      "POST /api/v1/assistant/client-invitations/client-new/resends": () =>
        limited("staff_email_throttled", 892),
    });

    await submitNewClient(screen);
    await fireEvent.press(await screen.findByRole("button", { name: "Reenviar enlace" }));

    await screen.findByText("Podrás enviarlo en 14:52.");
    expectCardNotice(screen, "Podrás enviarlo en 14:52.");
  });

  it("frames the invitation card as S06 draws it", async () => {
    const screen = await openClientSearch({
      ...assistantRoutes(),
      ...overviewRoutes,
      "POST /api/v1/assistant/client-invitations": createdAs("invited"),
    });

    await submitNewClient(screen);
    const title = await screen.findByText("Cuenta pendiente de activación");

    // E-C12: a white card, never the amber block.
    expect(screen.getByTestId("pending-card")).toHaveStyle({
      backgroundColor: "#FFFBFB",
      borderRadius: 20,
    });
    expect(title).toHaveStyle({ fontSize: 16 });
  });
});
