import {
  getGetIncomeReportQueryKey,
  getListAdminClientsQueryKey,
} from "@pilates/api-contracts";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import {
  apiUrl,
  jsonResponse,
  problemResponse,
  server,
  useMockServer,
} from "../test/msw";
import {
  paymentPage,
  paymentRow,
  paymentsPath,
  pendingBadgeHandler,
  valeriaPayment,
} from "../test/payment-fixtures";
import { renderAdmin } from "../test/render-admin";
import { signedInHandlers } from "../test/session-handlers";

const voidedSale = paymentRow("09", "Camila Rojas", {
  state: "voided",
  voidReason: "Se registró el plan equivocado",
  decidedAt: "2026-09-21T16:00:00.000Z",
  receiptAvailable: false,
});

const voids: { reason: string }[] = [];

const statusChip = (name: string) =>
  within(screen.getByRole("group", { name: "Estado" })).getByRole("button", {
    name,
  });

// FIX-091 (W4 B): «Anular venta» lives in the row's «⋯» menu.
const voidFromMenu = async (
  user: { click: (element: Element) => Promise<void> },
  row: HTMLElement,
  clientName: string,
) => {
  await user.click(
    within(row).getByRole("button", { name: `Acciones de ${clientName}` }),
  );
  await user.click(screen.getByRole("menuitem", { name: "Anular venta" }));
};

describe("AW28 Anular venta", () => {
  useMockServer();
  beforeEach(() => {
    voids.length = 0;
    server.use(...signedInHandlers(), pendingBadgeHandler(0));
  });

  it("asks for a reason and voids the confirmed sale", async () => {
    server.use(
      http.get(apiUrl(paymentsPath), ({ request }) => {
        const status = new URL(request.url).searchParams.get("status");
        if (status === "confirmed") {
          return jsonResponse(
            paymentPage([valeriaPayment], { pendingCount: 0 }),
          );
        }
        return jsonResponse(paymentPage([voidedSale], { pendingCount: 0 }));
      }),
      http.post(
        apiUrl(`${paymentsPath}/:paymentId/void`),
        async ({ request }) => {
          voids.push((await request.json()) as { reason: string });
          return jsonResponse({
            paymentId: valeriaPayment.id,
            state: "voided",
            voidReason: voids[0]?.reason,
            cancelledBookings: 1,
          });
        },
      ),
    );
    const { user } = renderAdmin("/dinero/pagos");
    await screen.findByRole("heading", { level: 1, name: "Pagos" });
    await user.click(statusChip("Confirmados"));
    const row = (await screen.findByRole("cell", { name: /Valeria Quiroga/ }))
      .parentElement as HTMLElement;
    await voidFromMenu(user, row, "Valeria Quiroga");

    const dialog = await screen.findByRole("alertdialog", {
      name: /Anular la venta/,
    });
    const confirm = within(dialog).getByRole("button", {
      name: "Anular venta",
    });
    expect(confirm).toBeDisabled();
    fireEvent.change(within(dialog).getByRole("textbox", { name: "Motivo" }), {
      target: { value: "   " },
    });
    expect(confirm).toBeDisabled();
    fireEvent.change(within(dialog).getByRole("textbox", { name: "Motivo" }), {
      target: { value: "Se registró el plan equivocado" },
    });
    await user.click(confirm);

    await waitFor(() =>
      expect(voids).toEqual([{ reason: "Se registró el plan equivocado" }]),
    );
    await user.click(statusChip("Anulados"));
    const voided = (await screen.findByRole("cell", { name: /Camila Rojas/ }))
      .parentElement as HTMLElement;
    expect(
      within(voided).getByText("Se registró el plan equivocado"),
    ).toBeVisible();
    expect(within(voided).getByText("Anulado")).toBeVisible();
  });

  it("keeps a click inside the dialog from opening the row's panel", async () => {
    const withInvoice = {
      ...valeriaPayment,
      invoiceData: { taxId: "1020304050", name: "Estudio Valeria SRL" },
    };
    server.use(
      http.get(apiUrl(paymentsPath), () =>
        jsonResponse(paymentPage([withInvoice], { pendingCount: 0 })),
      ),
    );
    const { user } = renderAdmin("/dinero/pagos");
    await screen.findByRole("heading", { level: 1, name: "Pagos" });
    await user.click(statusChip("Confirmados"));
    const row = (await screen.findByRole("cell", { name: /Valeria Quiroga/ }))
      .parentElement as HTMLElement;
    await voidFromMenu(user, row, "Valeria Quiroga");

    const dialog = await screen.findByRole("alertdialog", {
      name: /Anular la venta/,
    });
    await user.click(within(dialog).getByRole("textbox", { name: "Motivo" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  // The void may give back days to her earlier plan and her founder place.
  it("leaves nothing read before the void as current", async () => {
    server.use(
      http.get(apiUrl(paymentsPath), () =>
        jsonResponse(paymentPage([valeriaPayment], { pendingCount: 0 })),
      ),
      http.post(apiUrl(`${paymentsPath}/:paymentId/void`), () =>
        jsonResponse({ paymentId: valeriaPayment.id, state: "voided" }),
      ),
    );
    const { user, queryClient } = renderAdmin("/dinero/pagos?status=confirmed");
    const clients = getListAdminClientsQueryKey({ page: 1, pageSize: 20 });
    const income = getGetIncomeReportQueryKey();
    const row = (await screen.findByRole("cell", { name: /Valeria Quiroga/ }))
      .parentElement as HTMLElement;
    queryClient.setQueryData(clients, {});
    queryClient.setQueryData(income, {});
    await voidFromMenu(user, row, "Valeria Quiroga");
    const dialog = await screen.findByRole("alertdialog");
    fireEvent.change(within(dialog).getByRole("textbox", { name: "Motivo" }), {
      target: { value: "Un error de caja" },
    });
    await user.click(
      within(dialog).getByRole("button", { name: "Anular venta" }),
    );

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
    expect(queryClient.getQueryState(clients)?.isInvalidated).toBe(true);
    expect(queryClient.getQueryState(income)?.isInvalidated).toBe(true);
  });

  it("keeps the dialog open when the void is refused", async () => {
    server.use(
      http.get(apiUrl(paymentsPath), () =>
        jsonResponse(paymentPage([valeriaPayment], { pendingCount: 0 })),
      ),
      http.post(apiUrl(`${paymentsPath}/:paymentId/void`), () =>
        problemResponse(409, "payment_already_voided"),
      ),
    );
    const { user } = renderAdmin("/dinero/pagos?status=confirmed");
    const row = (await screen.findByRole("cell", { name: /Valeria Quiroga/ }))
      .parentElement as HTMLElement;
    await voidFromMenu(user, row, "Valeria Quiroga");
    const dialog = await screen.findByRole("alertdialog");
    fireEvent.change(within(dialog).getByRole("textbox", { name: "Motivo" }), {
      target: { value: "Un error de caja" },
    });
    await user.click(
      within(dialog).getByRole("button", { name: "Anular venta" }),
    );

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "Esta venta ya fue anulada.",
    );
  });

  it("gives the focus back to «⋯» when it closes (6-11)", async () => {
    server.use(
      http.get(apiUrl(paymentsPath), () =>
        jsonResponse(paymentPage([valeriaPayment], { pendingCount: 0 })),
      ),
    );
    const { user } = renderAdmin("/dinero/pagos?status=confirmed");
    const row = await screen.findByRole("row", {
      name: new RegExp(valeriaPayment.clientName),
    });
    const menu = within(row).getByRole("button", {
      name: `Acciones de ${valeriaPayment.clientName}`,
    });
    menu.focus();
    await user.keyboard("{Enter}");
    await user.keyboard("{End}");
    expect(
      screen.getByRole("menuitem", { name: "Anular venta" }),
    ).toHaveFocus();
    await user.keyboard("{Enter}");
    await screen.findByRole("alertdialog");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(menu).toHaveFocus());
  });

  it("hides Anular venta on a confirmed evaluation", async () => {
    const evaluation = paymentRow("05", "Lucía Fernández", {
      state: "confirmed",
      kind: "evaluation",
      planName: "Evaluación nutricional",
      decidedAt: "2026-09-20T15:00:00.000Z",
    });
    server.use(
      http.get(apiUrl(paymentsPath), () =>
        jsonResponse(paymentPage([evaluation], { pendingCount: 0 })),
      ),
    );
    const { user } = renderAdmin("/dinero/pagos?status=confirmed");
    await user.click(
      await screen.findByRole("button", {
        name: "Acciones de Lucía Fernández",
      }),
    );
    expect(
      (await screen.findAllByRole("menuitem")).map((item) => item.textContent),
    ).toEqual(["Ver factura"]);
  });
});
