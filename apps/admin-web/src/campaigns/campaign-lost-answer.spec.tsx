import { onlineManager } from "@tanstack/react-query";
import { act, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { apiUrl, jsonResponse, server, useMockServer } from "../test/msw";
import { emptyPageHandlers } from "../test/page-handlers";
import { renderAdmin } from "../test/render-admin";
import { signedInHandlers } from "../test/session-handlers";

const path = "/api/v1/administrator/campaigns";
const warning = /^Ya diste la campaña «Navidad»/;

// Finding 92: giving a campaign twice gives the classes twice, so the page
// warns first, also when the answer to the first one never arrived.
describe("a campaign whose answer was lost", () => {
  useMockServer();
  afterEach(() => onlineManager.setOnline(true));
  let grants: Map<string | null, number>;

  // As the server: each new key gives the classes again.
  const giveNavidadAndLoseTheAnswer = async (atTheCut?: () => void) => {
    grants = new Map();
    let posts = 0;
    server.use(
      ...signedInHandlers(),
      ...emptyPageHandlers(),
      http.get(apiUrl(`${path}/preview`), () =>
        jsonResponse({
          recipientCount: 12,
          owed: [],
          skipped: [],
          pastCampaigns:
            grants.size > 0
              ? [{ name: "Navidad", grantedAt: new Date().toISOString() }]
              : [],
        }),
      ),
      http.post(apiUrl(path), async ({ request }) => {
        posts += 1;
        const { classes } = (await request.json()) as { classes: number };
        grants.set(request.headers.get("idempotency-key"), classes);
        if (posts === 1) {
          atTheCut?.();
          return HttpResponse.error();
        }
        return jsonResponse(
          { name: "Navidad", classes, granted: [], owed: [], skipped: [] },
          201,
        );
      }),
    );
    const { user } = renderAdmin("/promociones/clases-de-campana");
    await user.click(
      await screen.findByRole("button", { name: "Nueva campaña" }),
    );
    const panel = await screen.findByRole("dialog", { name: "Nueva campaña" });
    await user.type(
      within(panel).getByLabelText("Nombre de la campaña"),
      "Navidad",
    );
    const give = async (label: string) => {
      await user.click(within(panel).getByRole("button", { name: label }));
      await user.click(
        await screen.findByRole("button", { name: "Confirmar campaña" }),
      );
    };
    await give("Regalar 12 clases");
    await within(panel).findByText(/No pudimos dar las clases/);
    return { user, panel, give };
  };

  it("warns that it was already given once the number changes", async () => {
    const { user, panel } = await giveNavidadAndLoseTheAnswer();
    await user.click(within(panel).getByRole("button", { name: "Una más" }));

    expect(await within(panel).findByText(warning)).toBeVisible();
  });

  it("tries the same one again without a warning, and it counts once", async () => {
    const { panel, give } = await giveNavidadAndLoseTheAnswer();
    // The list behind the panel already names it.
    await waitFor(() =>
      expect(screen.getByText("Navidad", { selector: "td *" })).toBeVisible(),
    );
    expect(within(panel).queryByText(warning)).toBeNull();

    await give("Regalar 12 clases");
    await screen.findByText(/recibieron/);
    expect([...grants.values()]).toEqual([1]);
  });

  it("asks nothing until it can read what was given", async () => {
    const { user, panel } = await giveNavidadAndLoseTheAnswer(() =>
      onlineManager.setOnline(false),
    );
    await user.click(within(panel).getByRole("button", { name: "Una más" }));
    await user.click(
      within(panel).getByRole("button", { name: "Regalar 24 clases" }),
    );
    expect(within(panel).getByText(/No pudimos dar las clases/)).toBeVisible();
    expect(screen.queryByRole("alertdialog")).toBeNull();

    act(() => onlineManager.setOnline(true));
    expect(await within(panel).findByText(warning)).toBeVisible();
    expect(grants.size).toBe(1);
  });

  it("keeps the panel when the list fails, and warns once it is read", async () => {
    let failures = 0;
    const { user, panel } = await giveNavidadAndLoseTheAnswer(() =>
      server.use(
        http.get(apiUrl(`${path}/preview`), () => {
          failures += 1;
          return failures <= 2 ? HttpResponse.error() : undefined;
        }),
      ),
    );
    await waitFor(() => expect(failures).toBe(2), { timeout: 5_000 });
    await user.click(within(panel).getByRole("button", { name: "Una más" }));
    await user.click(
      within(panel).getByRole("button", { name: "Regalar 24 clases" }),
    );

    expect(await within(panel).findByText(warning)).toBeVisible();
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(grants.size).toBe(1);
  });
});
