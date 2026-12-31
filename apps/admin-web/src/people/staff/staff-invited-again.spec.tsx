import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { apiUrl, server, useMockServer, jsonResponse } from "../../test/msw";
import {
  allBranchesHandler,
  emma,
  staffMembersPath,
  staffPage,
  valentina,
} from "../../test/people-fixtures";
import { renderAdmin } from "../../test/render-admin";
import { signedInHandlers } from "../../test/session-handlers";

const linkWorks =
  "Ya enviamos un correo a esa dirección hace poco. El enlace vigente sigue sirviendo.";
const pendingLorena = {
  ...valentina,
  name: "Lorena Paz",
  email: "lorena@emmapilates.bo",
  status: "pending" as const,
  activationExpiresAt: "2099-03-05T15:00:00.000Z",
};

// Cancelling an invitation voids its links (Test 21), so only one still
// pending has a link that works. The server refuses both with one code.
describe("inviting an address that was emailed a moment ago", () => {
  useMockServer();

  const inviteLorena = async (
    pending: unknown[] | null,
    retryAfter: string | null = "40",
  ) => {
    server.use(
      ...signedInHandlers(),
      allBranchesHandler(),
      http.get(apiUrl(staffMembersPath), ({ request }) => {
        const status = new URL(request.url).searchParams.get("status");
        if (status !== "pending") return jsonResponse(staffPage([emma]));
        return pending === null
          ? HttpResponse.error()
          : jsonResponse(staffPage(pending as (typeof emma)[]));
      }),
      http.post(apiUrl(staffMembersPath), () =>
        HttpResponse.json(
          { code: "email_throttled", status: 429 },
          {
            status: 429,
            headers: {
              "content-type": "application/problem+json",
              ...(retryAfter === null ? {} : { "retry-after": retryAfter }),
            },
          },
        ),
      ),
    );
    const { user } = renderAdmin("/estudio/personal");
    await screen.findByRole("cell", { name: /Emma Vargas/ });
    await user.click(screen.getByRole("button", { name: "Nuevo miembro" }));
    const panel = await screen.findByRole("region", { name: "Nuevo miembro" });
    await user.type(within(panel).getByLabelText("Nombre"), "Lorena Paz");
    await user.type(
      within(panel).getByLabelText("Correo electrónico"),
      "Lorena@emmapilates.bo",
    );
    await user.type(within(panel).getByLabelText("Celular"), "71234567");
    await user.click(within(panel).getByRole("radio", { name: "Femenino" }));
    await user.click(
      within(panel).getByRole("radio", { name: "Administradora" }),
    );
    await user.click(within(panel).getByRole("button", { name: "Guardar" }));
    return panel;
  };

  it("says the link still works while her invitation is pending", async () => {
    const panel = await inviteLorena([pendingLorena]);
    expect(await within(panel).findByText(linkWorks)).toBeVisible();
  });

  it.each([
    ["her invitation was cancelled", []],
    [
      "her last link expired",
      [{ ...pendingLorena, activationExpiresAt: "2026-01-05T15:00:00.000Z" }],
    ],
    ["the pending invitations cannot be read", null],
  ])("asks to wait, and promises no link, when %s", async (_case, pending) => {
    const panel = await inviteLorena(pending);
    expect(
      await within(panel).findByText(
        "Ya enviamos un correo a esa dirección hace poco. Espera un minuto y vuelve a invitar.",
        {},
        { timeout: 5_000 },
      ),
    ).toBeVisible();
    expect(within(panel).queryByText(/enlace vigente/)).toBeNull();
  });

  it("asks for the server's own wait when it is longer", async () => {
    const panel = await inviteLorena([], "1500");
    expect(
      await within(panel).findByText(/Espera 25 minutos y vuelve a invitar\.$/),
    ).toBeVisible();
  });
});
