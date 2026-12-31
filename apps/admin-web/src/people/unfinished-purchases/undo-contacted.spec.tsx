import type { UnfinishedPurchaseDto } from "@pilates/api-contracts";
import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import {
  apiUrl,
  jsonResponse,
  problemResponse,
  server,
  useMockServer,
} from "../../test/msw";
import { renderAdmin } from "../../test/render-admin";
import { signedInHandlers } from "../../test/session-handlers";
import { unfinishedPurchasesPath } from "../../test/unfinished-purchase-fixtures";

const purchase = (last: string, name: string): UnfinishedPurchaseDto => ({
  purchaseIntentId: `d1000000-0000-5000-8000-00000000000${last}`,
  clientId: `c1000000-0000-5000-8000-00000000001${last}`,
  name,
  photo: null,
  phone: "+591 70000021",
  classAllowance: 12,
  amountDueCentavos: 69_700,
  hasReceipt: true,
  expiresAt: new Date(Date.now() + 5 * 3_600_000).toISOString(),
  open: true,
  contactable: true,
  holdsFounderPlace: false,
});
const brenda = purchase("1", "Brenda Salinas");
const jimena = purchase("3", "Jimena Soria");
const contactedPath = apiUrl(`${unfinishedPurchasesPath}/:id/contacted`);

// List item 22: «Contactada» takes her off the list at once, so a slip needs
// a way back, as in the Staff app.
describe("undoing «Contactada»", () => {
  useMockServer();
  let contacted: string[];
  let undone: string[];

  beforeEach(() => {
    contacted = [];
    undone = [];
    server.use(...signedInHandlers());
    server.use(
      http.get(apiUrl(unfinishedPurchasesPath), () => {
        const items = [brenda, jimena].filter(
          (item) => !contacted.includes(item.purchaseIntentId),
        );
        return jsonResponse({ items, totalItems: items.length });
      }),
      http.post(contactedPath, ({ params }) => {
        contacted.push(String(params.id));
        return new Response(null, { status: 204 });
      }),
      http.delete(contactedPath, ({ params }) => {
        undone.push(String(params.id));
        contacted = contacted.filter((id) => id !== params.id);
        return new Response(null, { status: 204 });
      }),
    );
  });

  const mark = async (
    user: ReturnType<typeof renderAdmin>["user"],
    name: string,
  ) => {
    const row = (await screen.findByText(name)).closest("tr")!;
    await user.click(within(row).getByRole("button", { name: "Contactada" }));
  };
  const markBrenda = async () => {
    const { user } = renderAdmin("/clientas/para-contactar");
    await user.click(
      await screen.findByRole("button", { name: /^Compras sin terminar/ }),
    );
    await mark(user, brenda.name);
    const notice = (
      await screen.findByText("Marcaste a Brenda como contactada.")
    ).closest('[role="status"]') as HTMLElement;
    await waitFor(() =>
      expect(screen.queryByText(brenda.name)).not.toBeInTheDocument(),
    );
    return { user, notice };
  };
  const undo = { name: "Deshacer" };

  it("brings her back to the list from the notice", async () => {
    const { user, notice } = await markBrenda();
    await user.click(within(notice).getByRole("button", undo));

    expect(await screen.findByText(brenda.name)).toBeVisible();
    expect(undone).toEqual([brenda.purchaseIntentId]);
    expect(screen.queryByText(/^Marcaste a/)).not.toBeInTheDocument();
  });

  it("undoes the last one marked, with a notice of her own", async () => {
    const { user, notice } = await markBrenda();
    await mark(user, jimena.name);
    await screen.findByText("Marcaste a Jimena como contactada.");
    // The first notice hides by itself; the second starts its own time.
    expect(notice).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", undo));

    expect(await screen.findByText(jimena.name)).toBeVisible();
    expect(undone).toEqual([jimena.purchaseIntentId]);
    expect(screen.queryByText(brenda.name)).not.toBeInTheDocument();
  });

  it("says when it could not, and tries again", async () => {
    const { user } = await markBrenda();
    server.use(
      http.delete(
        contactedPath,
        () => problemResponse(500, "unexpected_error"),
        { once: true },
      ),
    );
    await user.click(screen.getByRole("button", undo));

    expect(
      await screen.findByText("No pudimos deshacer el contacto."),
    ).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));

    expect(await screen.findByText(brenda.name)).toBeVisible();
    expect(undone).toEqual([brenda.purchaseIntentId]);
    expect(
      screen.queryByText("No pudimos deshacer el contacto."),
    ).not.toBeInTheDocument();
  });

  it("says she left the list when there is nothing to undo", async () => {
    const { user } = await markBrenda();
    server.use(
      http.delete(contactedPath, () =>
        problemResponse(404, "purchase_intent_not_found"),
      ),
    );
    await user.click(screen.getByRole("button", undo));

    expect(await screen.findByText("Ya no está en la lista.")).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Reintentar" }),
    ).not.toBeInTheDocument();
  });
});
