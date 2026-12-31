import { clearMobileQueryCache } from "@pilates/mobile-core";
import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";

import { jsonResponse } from "../test-support";
import { assistantRoutes, invitation, lucia, openLucia, overview } from "./assistant-fixtures";

jest.setTimeout(20_000);

const path = "/api/v1/assistant/client-invitations/client-lucia";
const words =
  "No llegan los correos a lucia@example.com. Pídele que ponga otro en su app: Perfil, «Editar».";

const delivery = (bounced: boolean, email = lucia.email) =>
  jsonResponse({
    clientId: lucia.id,
    email,
    bounced,
    bouncedAt: bounced ? "2026-11-20T15:00:00.000Z" : null,
  });

const fileOf = (
  accountStatus: "active" | "disabled" | "pending",
  answer: () => Response = () => delivery(true),
) => ({
  ...assistantRoutes(),
  "/api/v1/assistant/clients/client-lucia": () =>
    jsonResponse({ ...overview, client: { ...lucia, accountStatus } }),
  [path]: () => jsonResponse({ ...invitation, clientId: lucia.id, email: lucia.email }),
  [`${path}/email-delivery`]: answer,
});

// V09-6 (E-C08g, E-C08gT): emails to her address bounce and she already has an
// account, so only she can change it, in her app.
describe("a Client whose email bounced", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("says so between her name and her plan, with nothing to press", async () => {
    const screen = await openLucia(fileOf("active"));

    const notice = await screen.findByTestId("client-bounced-email");
    expect(within(notice).getByText("El correo rebotó")).toBeOnTheScreen();
    expect(within(notice).getByText(words)).toBeOnTheScreen();
    expect(within(notice).getByTestId("glyph-alert", { includeHiddenElements: true })).toBeTruthy();
    expect(within(notice).queryByRole("button")).toBeNull();
    // In the order they are drawn: her contact line, the notice, her plan.
    const drawn = screen
      .getAllByText(/\+591|^El correo rebotó$|^clases disponibles$/)
      .map((line) => String(line.props.children));
    expect(drawn).toEqual([
      expect.stringContaining("+591"),
      "El correo rebotó",
      "clases disponibles",
    ]);
  });

  it("leaves a pending account's own card alone, never both", async () => {
    const screen = await openLucia(fileOf("pending"));

    expect(await screen.findByText("El correo rebotó")).toBeOnTheScreen();
    expect(screen.getByTestId("pending-card")).toBeOnTheScreen();
    expect(screen.queryByTestId("client-bounced-email")).toBeNull();
    expect(screen.queryByText(words)).toBeNull();
  });

  it.each([
    ["nothing bounced", () => delivery(false)],
    ["the read fails", () => jsonResponse({ code: "internal_error", status: 500 }, 500)],
  ])("shows her file as always when %s", async (_, answer) => {
    const asked = jest.fn(answer);
    const screen = await openLucia(fileOf("active", asked));

    await waitFor(() => expect(asked).toHaveBeenCalled());
    expect(await screen.findByText("Reservar clase")).toBeOnTheScreen();
    expect(screen.queryByText("El correo rebotó")).toBeNull();
    expect(screen.queryByText(/No pudimos/)).toBeNull();
  });

  it("goes away with a refresh of her file once her new address is confirmed", async () => {
    let confirmed = false;
    const screen = await openLucia(
      fileOf("active", () => (confirmed ? delivery(false, "nueva@example.com") : delivery(true))),
    );
    await screen.findByTestId("client-bounced-email");

    confirmed = true;
    const [refreshControl] = screen.getByTestId("client-overview-scroll").children;
    await fireEvent(refreshControl as never, "refresh");

    await waitFor(() => expect(screen.queryByTestId("client-bounced-email")).toBeNull());
  });
});
