import { screen, waitFor, within } from "@testing-library/react";
import type userEvent from "@testing-library/user-event";
import { http } from "msw";
import { apiUrl, jsonResponse, server, useMockServer } from "../test/msw";
import {
  paymentPage,
  paymentRow,
  paymentsPath,
  pendingBadgeHandler,
  sofiaPayment,
} from "../test/payment-fixtures";
import { renderAdmin } from "../test/render-admin";
import { signedInHandlers } from "../test/session-handlers";

const ana = { taxId: "4567891", name: "Ana María Pérez" };
const unbilledCash = paymentRow("21", "Ana Pérez", {
  method: "cash",
  state: "confirmed",
  decidedAt: "2026-10-22T14:00:00.000Z",
  invoiceData: ana,
});
const issuedTransfer = paymentRow("22", "Valeria Quiroga", {
  state: "confirmed",
  decidedAt: "2026-10-21T14:00:00.000Z",
  invoiceData: { taxId: "1020304050", name: "Estudio Valeria SRL" },
  invoiceIssued: {
    issuedAt: "2026-10-23T15:00:00.000Z",
    issuedByName: "Paola Mendoza",
  },
});
const plainCash = paymentRow("23", "Isabel Arce", {
  method: "cash",
  state: "confirmed",
  decidedAt: "2026-10-20T14:00:00.000Z",
});
const pendingWithData = paymentRow("24", "Sofía Guzmán", { invoiceData: ana });

const reads: URLSearchParams[] = [];
const paymentTable = (respond: (params: URLSearchParams) => Response) =>
  http.get(apiUrl(paymentsPath), ({ request }) => {
    const params = new URL(request.url).searchParams;
    if (params.get("pageSize") === "1") return undefined;
    reads.push(params);
    return respond(params);
  });

const rowOf = async (name: RegExp) =>
  (await screen.findByRole("cell", { name })).parentElement as HTMLElement;
// FIX-091 (W4 B): the row's «⋯» menu, opened, as its items' names.
const menuItems = async (
  user: ReturnType<typeof userEvent.setup>,
  row: HTMLElement,
  clientName: string,
) => {
  await user.click(
    within(row).getByRole("button", { name: `Acciones de ${clientName}` }),
  );
  return (await screen.findAllByRole("menuitem")).map(
    (item) => item.textContent,
  );
};
const invoiceCell = (row: HTMLElement) =>
  within(row).getByRole("cell", {
    name: (_name, element) => element.getAttribute("data-label") === "Factura",
  });

const readBlob = (blob: Blob) =>
  new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.readAsText(blob);
  });

// PAY-007, design follow-up 147: AW28 lists every sale for the accountant.
describe("AW28 Pagos invoices", () => {
  useMockServer();
  beforeEach(() => {
    reads.length = 0;
    server.use(...signedInHandlers());
    server.use(pendingBadgeHandler(1));
  });

  it("shows the method and where the invoice of every sale stands", async () => {
    server.use(
      paymentTable(() =>
        jsonResponse(
          paymentPage([
            pendingWithData,
            unbilledCash,
            issuedTransfer,
            plainCash,
          ]),
        ),
      ),
    );
    const { user } = renderAdmin("/dinero/pagos?status=all");

    const pending = await rowOf(/Sofía Guzmán/);
    expect(within(pending).getByText(/ · Plan · QR$/)).toBeVisible();
    expect(within(invoiceCell(pending)).getByText("—")).toBeVisible();
    expect(
      within(pending).queryByRole("button", { name: /Marcar emitida/ }),
    ).not.toBeInTheDocument();

    const cash = await rowOf(/Ana Pérez/);
    expect(within(cash).getByText(/ · Plan · Efectivo$/)).toBeVisible();
    // FIX-044: «Marcar emitida» is gone; the invoice is uploaded instead.
    expect(within(invoiceCell(cash)).getByText("Por emitir")).toBeVisible();
    expect(await menuItems(user, cash, "Ana Pérez")).toContain("Subir factura");
    await user.keyboard("{Escape}");
    expect(
      within(cash).queryByRole("button", { name: /Marcar emitida/ }),
    ).not.toBeInTheDocument();

    // A mark set before FIX-044 has no file: «Emitida · sin archivo».
    const issued = await rowOf(/Valeria Quiroga/);
    expect(
      within(invoiceCell(issued)).getByText("Emitida · sin archivo"),
    ).toBeVisible();
    expect(await menuItems(user, issued, "Valeria Quiroga")).toContain(
      "Subir factura",
    );
    await user.keyboard("{Escape}");
    expect(
      within(issued).queryByRole("button", { name: /Deshacer/ }),
    ).not.toBeInTheDocument();

    const plain = await rowOf(/Isabel Arce/);
    expect(within(invoiceCell(plain)).getByText("Sin factura")).toBeVisible();
  });

  // 3-A5-01: its panel said «Confirmado» and offered an upload the API refuses.
  it("offers no invoice of a rejected transfer that asked for one", async () => {
    const rejected = paymentRow("25", "Rosa Lima", {
      state: "rejected",
      decidedAt: "2026-10-20T14:00:00.000Z",
      invoiceData: ana,
    });
    server.use(paymentTable(() => jsonResponse(paymentPage([rejected]))));
    const { user } = renderAdmin("/dinero/pagos?status=rejected");

    const row = await rowOf(/Rosa Lima/);
    expect(within(invoiceCell(row)).getByText("Sin factura")).toBeVisible();
    expect(
      within(row).queryByRole("button", { name: "Acciones de Rosa Lima" }),
    ).not.toBeInTheDocument();
    await user.click(row);
    expect(screen.queryByRole("region", { name: /Factura/ })).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("filters the sales still unbilled and keeps the filter in the address", async () => {
    server.use(
      paymentTable((params) =>
        jsonResponse(
          paymentPage(
            params.get("invoice") === "unissued"
              ? [unbilledCash]
              : [sofiaPayment],
          ),
        ),
      ),
    );
    const { router, user } = renderAdmin("/dinero/pagos");
    await rowOf(/Sofía Guzmán/);

    await user.click(
      screen.getByRole("button", { name: /^Factura por subir/ }),
    );

    expect(await rowOf(/Ana Pérez/)).toBeInTheDocument();
    expect(reads.at(-1)?.get("invoice")).toBe("unissued");
    expect(router.state.matches.at(-1)?.search).toMatchObject({
      invoice: "unissued",
      page: 1,
    });
  });

  it("says when no sale is waiting for its invoice", async () => {
    server.use(paymentTable(() => jsonResponse(paymentPage([]))));
    renderAdmin("/dinero/pagos?status=all&invoice=unissued");

    expect(
      await screen.findByText("No hay facturas pendientes."),
    ).toBeInTheDocument();
  });

  describe("Exportar CSV", () => {
    let saved: { name: string; blob: Blob } | undefined;
    let createObjectURL: typeof URL.createObjectURL;
    let click: jest.SpyInstance;

    beforeEach(() => {
      saved = undefined;
      createObjectURL = URL.createObjectURL;
      let blob: Blob | undefined;
      URL.createObjectURL = (value: Blob | MediaSource) => {
        blob = value as Blob;
        return "blob:test/pagos";
      };
      click = jest
        .spyOn(HTMLAnchorElement.prototype, "click")
        .mockImplementation(function (this: HTMLAnchorElement) {
          if (blob !== undefined) saved = { name: this.download, blob };
        });
    });

    afterEach(() => {
      URL.createObjectURL = createObjectURL;
      click.mockRestore();
    });

    it("downloads every page of the filtered sales", async () => {
      server.use(
        paymentTable((params) =>
          jsonResponse(
            params.get("pageSize") === "100"
              ? paymentPage(
                  params.get("page") === "1"
                    ? [unbilledCash]
                    : [issuedTransfer],
                  {
                    page: Number(params.get("page")),
                    pageSize: 100,
                    totalItems: 101,
                  },
                )
              : paymentPage([unbilledCash], { totalItems: 2 }),
          ),
        ),
      );
      const { user } = renderAdmin(
        "/dinero/pagos?status=confirmed&invoice=unissued",
      );
      await rowOf(/Ana Pérez/);

      await user.click(screen.getByRole("button", { name: "Exportar CSV" }));

      await waitFor(() => expect(saved).toBeDefined());
      expect(saved?.name).toMatch(/^pagos-\d{4}-\d{2}-\d{2}\.csv$/);
      expect(saved?.blob.type).toBe("text/csv;charset=utf-8");
      const exports = reads.filter(
        (params) => params.get("pageSize") === "100",
      );
      expect(exports.map((params) => params.get("page"))).toEqual(["1", "2"]);
      expect(
        exports.every(
          (params) =>
            params.get("status") === "confirmed" &&
            params.get("invoice") === "unissued",
        ),
      ).toBe(true);
      const text = saved === undefined ? "" : await readBlob(saved.blob);
      expect(text.split("\r\n")).toHaveLength(4);
      expect(text).toContain("Estudio Valeria SRL");
    });
  });

  // 3-A5-05 (RW-pagos-factura-no-pidio)
  it("opens a sale whose Client asked for no invoice", async () => {
    server.use(
      paymentTable(() => jsonResponse(paymentPage([plainCash]))),
      http.get(apiUrl(`/api/v1/staff/payments/${plainCash.id}/invoice`), () =>
        jsonResponse({
          paymentId: plainCash.id,
          clientId: plainCash.clientId,
          clientName: "Isabel Arce",
          purchaseLabel: "Paquete de 8 clases",
          amountDueCentavos: 56_000,
          method: "cash",
          confirmedAt: "2026-10-20T14:00:00.000Z",
          voided: false,
          invoiceData: null,
          invoiceIssued: null,
          file: null,
        }),
      ),
    );
    const { user } = renderAdmin("/dinero/pagos?status=all");
    await user.click(
      await screen.findByRole("button", { name: "Isabel Arce" }),
    );
    expect(
      await screen.findByText("La clienta no la pidió al pagar."),
    ).toBeVisible();
  });
});
