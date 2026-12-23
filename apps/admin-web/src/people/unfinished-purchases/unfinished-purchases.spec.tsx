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
import {
  coordinatorHandlers,
  signedInHandlers,
} from "../../test/session-handlers";
import {
  unfinishedPurchaseList,
  unfinishedPurchasesPath,
} from "../../test/unfinished-purchase-fixtures";

const inHours = (hours: number) =>
  new Date(Date.now() + hours * 3_600_000).toISOString();

const brenda: UnfinishedPurchaseDto = {
  purchaseIntentId: "d1000000-0000-5000-8000-000000000001",
  clientId: "c1000000-0000-5000-8000-000000000011",
  name: "Brenda Aliaga",
  photo: null,
  phone: "+591 70000021",
  classAllowance: 12,
  amountDueCentavos: 69_700,
  hasReceipt: true,
  expiresAt: inHours(5),
  open: true,
  contactable: true,
  holdsFounderPlace: true,
};

const gilian: UnfinishedPurchaseDto = {
  ...brenda,
  purchaseIntentId: "d1000000-0000-5000-8000-000000000002",
  clientId: "c1000000-0000-5000-8000-000000000012",
  name: "Gilian Torres",
  phone: "+591 70000023",
  classAllowance: 4,
  amountDueCentavos: 24_700,
  hasReceipt: false,
  contactable: false,
  holdsFounderPlace: false,
};

const jimena: UnfinishedPurchaseDto = {
  ...brenda,
  purchaseIntentId: "d1000000-0000-5000-8000-000000000003",
  clientId: "c1000000-0000-5000-8000-000000000013",
  name: "Jimena Soria",
  phone: null,
  classAllowance: 8,
  amountDueCentavos: 50_200,
  hasReceipt: false,
  expiresAt: inHours(-20),
  open: false,
  holdsFounderPlace: false,
};

const rowOf = async (name: string) =>
  (await screen.findByText(name)).closest("tr") as HTMLElement;

const openList = async () => {
  const rendered = renderAdmin("/clientas/para-contactar");
  await rendered.user.click(
    await screen.findByRole("button", { name: /^Compras sin terminar/ }),
  );
  return rendered;
};

const marking = (purchase: UnfinishedPurchaseDto) =>
  apiUrl(`${unfinishedPurchasesPath}/${purchase.purchaseIntentId}/contacted`);

const closing = (purchase: UnfinishedPurchaseDto) =>
  apiUrl(`${unfinishedPurchasesPath}/${purchase.purchaseIntentId}/close`);

describe("«Compras sin terminar» in Para contactar", () => {
  useMockServer();
  beforeEach(() => {
    server.use(...signedInHandlers());
  });

  it("opens from its chip and splits who uploaded the photo", async () => {
    server.use(unfinishedPurchaseList([brenda, gilian, jimena]));
    await openList();

    expect(
      await screen.findByRole("button", { name: "Compras sin terminar · 3" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("button", { name: "Seguimiento · 0" }),
    ).toBeVisible();
    expect(screen.getByText("3 compras")).toBeVisible();
    expect(
      screen.getByRole("heading", {
        name: "Subieron la foto y falta enviarla · 1",
      }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "No subieron la foto · 2" }),
    ).toBeVisible();

    const withPhoto = await rowOf("Brenda Aliaga");
    expect(within(withPhoto).getByText("12 clases")).toBeVisible();
    expect(within(withPhoto).getByText("Bs 697")).toBeVisible();
    expect(
      within(withPhoto).getByRole("link", { name: "Abrir WhatsApp" }),
    ).toHaveAttribute(
      "href",
      expect.stringContaining("https://wa.me/59170000021?text="),
    );
    expect(
      within(withPhoto).getByRole("button", { name: "Cerrar compra" }),
    ).toBeVisible();
  });

  it("writes to who has no photo only after the deadline, and closes only before", async () => {
    server.use(unfinishedPurchaseList([gilian, jimena]));
    await openList();

    const open = await rowOf("Gilian Torres");
    expect(
      within(open).getByText(/Escríbele después de esa hora\.$/),
    ).toBeVisible();
    expect(within(open).queryByRole("link")).not.toBeInTheDocument();
    expect(
      within(open).getByRole("button", { name: "Cerrar compra" }),
    ).toBeVisible();

    expect(
      within(open).queryByRole("button", { name: "Contactada" }),
    ).not.toBeInTheDocument();

    const closed = await rowOf("Jimena Soria");
    expect(within(closed).getByText("Sin teléfono")).toBeVisible();
    expect(
      within(closed).queryByRole("button", { name: "Cerrar compra" }),
    ).not.toBeInTheDocument();
  });

  it("marks who was written to, and she leaves the list", async () => {
    let items = [brenda, jimena];
    server.use(
      http.get(apiUrl(unfinishedPurchasesPath), () =>
        jsonResponse({ items, totalItems: items.length }),
      ),
      http.post(marking(brenda), () => {
        items = [jimena];
        return new Response(null, { status: 204 });
      }),
    );
    const { user } = await openList();
    await user.click(
      within(await rowOf("Brenda Aliaga")).getByRole("button", {
        name: "Contactada",
      }),
    );

    expect(
      await screen.findByText("Marcaste a Brenda Aliaga como contactada."),
    ).toBeVisible();
    await waitFor(() => {
      expect(screen.queryByText("Brenda Aliaga")).not.toBeInTheDocument();
    });
  });

  it("says so when she could not be marked", async () => {
    server.use(
      unfinishedPurchaseList([jimena]),
      http.post(marking(jimena), () =>
        problemResponse(500, "unexpected_error"),
      ),
    );
    const { user } = await openList();
    await user.click(await screen.findByRole("button", { name: "Contactada" }));

    expect(
      await screen.findByText(
        "No pudimos marcar a Jimena Soria. Inténtalo de nuevo.",
      ),
    ).toBeVisible();
    expect(screen.getByText("Jimena Soria")).toBeVisible();
  });

  it("asks with what she did meanwhile, not with what the list showed", async () => {
    let hasReceipt = false;
    server.use(
      http.get(apiUrl(unfinishedPurchasesPath), () =>
        jsonResponse({ items: [{ ...gilian, hasReceipt }], totalItems: 1 }),
      ),
    );
    const { user } = await openList();
    const close = await screen.findByRole("button", { name: "Cerrar compra" });
    hasReceipt = true;
    await user.click(close);

    expect(
      await within(await screen.findByRole("alertdialog")).findByText(
        /Subió una foto/,
      ),
    ).toBeVisible();
  });

  it("keeps the question when neither closing nor the list answers", async () => {
    let down = false;
    server.use(
      http.get(apiUrl(unfinishedPurchasesPath), () =>
        down
          ? problemResponse(500, "unexpected_error")
          : jsonResponse({ items: [brenda], totalItems: 1 }),
      ),
      http.post(closing(brenda), () =>
        problemResponse(500, "unexpected_error"),
      ),
    );
    const { user } = await openList();
    await user.click(
      await screen.findByRole("button", { name: "Cerrar compra" }),
    );
    const dialog = await screen.findByRole("alertdialog");
    down = true;
    await user.click(
      within(dialog).getByRole("button", { name: "Cerrar compra" }),
    );

    expect(
      await within(dialog).findByText(
        "No pudimos cerrar la compra. Inténtalo de nuevo.",
      ),
    ).toBeVisible();
    expect(screen.getByRole("alertdialog")).toBeVisible();
  });

  it("closes a purchase after asking, and says she can be charged", async () => {
    let items = [brenda, jimena];
    server.use(
      http.get(apiUrl(unfinishedPurchasesPath), () =>
        jsonResponse({ items, totalItems: items.length }),
      ),
      http.post(closing(brenda), () => {
        items = [jimena];
        return new Response(null, { status: 204 });
      }),
    );
    const { user } = await openList();
    await user.click(
      within(await rowOf("Brenda Aliaga")).getByRole("button", {
        name: "Cerrar compra",
      }),
    );

    const dialog = await screen.findByRole("alertdialog", {
      name: "¿Cerrar la compra de Brenda Aliaga?",
    });
    expect(
      within(dialog).getByText(
        "Podrás cobrarle en el estudio, o podrá elegir otro plan en su app. Su lugar de fundadora queda libre. Esto no se puede deshacer.",
      ),
    ).toBeVisible();
    expect(
      within(dialog).getByText(
        "Subió una foto: puede que ya haya pagado. Mira la cuenta del banco antes de cerrar.",
      ),
    ).toBeVisible();
    await user.click(
      within(dialog).getByRole("button", { name: "Cerrar compra" }),
    );

    expect(
      await screen.findByText(
        "Cerraste la compra de Brenda Aliaga. Ya puedes cobrarle.",
      ),
    ).toBeVisible();
    await waitFor(() => {
      expect(screen.queryByText("Brenda Aliaga")).not.toBeInTheDocument();
    });
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("names neither a founder place nor a photo she does not have", async () => {
    server.use(unfinishedPurchaseList([gilian]));
    const { user } = await openList();
    await user.click(
      await screen.findByRole("button", { name: "Cerrar compra" }),
    );

    const dialog = await screen.findByRole("alertdialog");
    expect(
      within(dialog).getByText(
        "Podrás cobrarle en el estudio, o podrá elegir otro plan en su app. Esto no se puede deshacer.",
      ),
    ).toBeVisible();
    expect(
      within(dialog).queryByText(/Subió una foto/),
    ).not.toBeInTheDocument();
  });

  it("keeps the question open when closing fails", async () => {
    server.use(
      unfinishedPurchaseList([brenda]),
      http.post(closing(brenda), () =>
        problemResponse(500, "unexpected_error"),
      ),
    );
    const { user } = await openList();
    await user.click(
      await screen.findByRole("button", { name: "Cerrar compra" }),
    );
    const dialog = await screen.findByRole("alertdialog");
    await user.click(
      within(dialog).getByRole("button", { name: "Cerrar compra" }),
    );

    expect(
      await within(dialog).findByText(
        "No pudimos cerrar la compra. Inténtalo de nuevo.",
      ),
    ).toBeVisible();
    expect(
      within(dialog).getByRole("button", { name: "Cerrar compra" }),
    ).toBeEnabled();
  });

  it("sends the Administrator to Pagos when the receipt came first", async () => {
    server.use(
      unfinishedPurchaseList([brenda]),
      http.post(closing(brenda), () =>
        problemResponse(409, "purchase_intent_not_open"),
      ),
    );
    const { user } = await openList();
    await user.click(
      await screen.findByRole("button", { name: "Cerrar compra" }),
    );
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Cerrar compra",
      }),
    );

    const dialog = await screen.findByRole("alertdialog", {
      name: "Brenda ya envió su comprobante",
    });
    expect(
      within(dialog).getByText(
        "Esta compra ya no se puede cerrar. Revisa el pago en Pagos.",
      ),
    ).toBeVisible();
    expect(
      within(dialog).getByRole("link", { name: "Ver pagos" }),
    ).toHaveAttribute("href", expect.stringContaining("/dinero/pagos"));
  });

  it("says nobody left a purchase halfway", async () => {
    server.use(unfinishedPurchaseList([]));
    await openList();

    expect(
      await screen.findByText("Ninguna compra quedó a medias."),
    ).toBeVisible();
    expect(
      screen.getByText(
        "Aquí aparece quien empieza una compra en la app y no envía su comprobante.",
      ),
    ).toBeVisible();
    expect(screen.queryByText(/Escribe una sola vez/)).not.toBeInTheDocument();
  });

  it("offers to try again when the list does not load", async () => {
    server.use(
      http.get(apiUrl(unfinishedPurchasesPath), () =>
        problemResponse(500, "unexpected_error"),
      ),
    );
    await openList();

    expect(
      await screen.findByText("No pudimos cargar las compras sin terminar."),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeVisible();
  });
});

describe("«Compras sin terminar» for the Coordinator", () => {
  useMockServer();
  beforeEach(() => {
    server.use(...coordinatorHandlers());
  });

  it("shows the amount too, and leaves the Payment to the Administrator", async () => {
    server.use(
      unfinishedPurchaseList([brenda]),
      http.post(closing(brenda), () =>
        problemResponse(409, "purchase_intent_not_open"),
      ),
    );
    const { user } = await openList();
    const row = await rowOf("Brenda Aliaga");
    expect(within(row).getByText("Bs 697")).toBeVisible();
    await user.click(
      within(row).getByRole("button", { name: "Cerrar compra" }),
    );

    const question = await screen.findByRole("alertdialog");
    expect(
      within(question).getByText(
        "Subió una foto: puede que ya haya pagado. Consulta con administración antes de cerrar.",
      ),
    ).toBeVisible();
    await user.click(
      within(question).getByRole("button", { name: "Cerrar compra" }),
    );

    expect(
      await screen.findByText(
        "Esta compra ya no se puede cerrar. Administración revisará el pago.",
      ),
    ).toBeVisible();
    expect(
      screen.queryByRole("link", { name: "Ver pagos" }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Entendido" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });
});
