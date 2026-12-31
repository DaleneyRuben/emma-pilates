import type { AdminPaymentDto } from "@pilates/api-contracts";
import { screen, within } from "@testing-library/react";
import { http } from "msw";
import { apiUrl, jsonResponse, server, useMockServer } from "../test/msw";
import {
  luciaPayment,
  paymentPage,
  paymentsPath,
  pendingBadgeHandler,
} from "../test/payment-fixtures";
import { renderAdmin } from "../test/render-admin";
import { signedInHandlers } from "../test/session-handlers";

const oneReceipt =
  "Hay un comprobante nuevo de un pago que no había llegado. Revísalo en la app Emma Pilates Staff.";

const openPayments = async (
  counts: { pendingCount: number; regularizationCount: number },
  items: AdminPaymentDto[] = [],
) => {
  server.use(
    http.get(apiUrl(paymentsPath), ({ request }) =>
      new URL(request.url).searchParams.get("pageSize") === "1"
        ? undefined
        : jsonResponse(paymentPage(items, counts)),
    ),
  );
  const rendered = renderAdmin("/dinero/pagos");
  await screen.findByRole("heading", { level: 1, name: "Pagos" });
  return { ...rendered, main: within(screen.getByRole("main")) };
};

// List 19: only the Staff app reviews the new receipt of an observed
// Payment, so Pagos says it waits there instead of «Todo al día».
describe("a new receipt that waits in the Staff app", () => {
  useMockServer();
  beforeEach(() => {
    server.use(...signedInHandlers(), pendingBadgeHandler());
  });

  it("says where it is reviewed and never that all is done", async () => {
    const { main } = await openPayments({
      pendingCount: 0,
      regularizationCount: 1,
    });

    const notice = await main.findByText(oneReceipt);
    expect(notice).toBeVisible();
    const chips = main.getByRole("group", { name: "Estado" });
    const empty = main.getByText("No hay otros pagos pendientes.");
    const follows = Node.DOCUMENT_POSITION_FOLLOWING;
    expect(chips.compareDocumentPosition(notice) & follows).toBeTruthy();
    expect(notice.compareDocumentPosition(empty) & follows).toBeTruthy();
    expect(main.getByText("Todo el estudio")).toBeVisible();
    expect(main.queryByText(/nada por revisar/)).toBeNull();
    expect(main.queryByText(/Todo al día/)).toBeNull();
    expect(main.queryByText(/Cuando una clienta envíe/)).toBeNull();
  });

  it("counts them when there are more", async () => {
    const { main } = await openPayments({
      pendingCount: 0,
      regularizationCount: 2,
    });

    expect(
      await main.findByText(
        "Hay 2 comprobantes nuevos de pagos que no habían llegado. Revísalos en la app Emma Pilates Staff.",
      ),
    ).toBeVisible();
  });

  it("keeps the count of the transfers to review here", async () => {
    const { main } = await openPayments(
      { pendingCount: 1, regularizationCount: 1 },
      [luciaPayment],
    );

    expect(await main.findByText(oneReceipt)).toBeVisible();
    expect(main.getByText("Todo el estudio · 1 por revisar")).toBeVisible();
  });

  it("shows the notice only under «Por revisar»", async () => {
    const { main, user } = await openPayments({
      pendingCount: 0,
      regularizationCount: 1,
    });
    await main.findByText(oneReceipt);

    await user.click(main.getByRole("button", { name: "Confirmados" }));

    expect(
      await main.findByText("Todavía no hay pagos confirmados."),
    ).toBeVisible();
    expect(main.queryByText(oneReceipt)).toBeNull();
    expect(main.queryByText(/nada por revisar/)).toBeNull();
  });

  it("says «Todo al día» when no receipt waits anywhere", async () => {
    const { main } = await openPayments({
      pendingCount: 0,
      regularizationCount: 0,
    });

    expect(
      await main.findByText("No hay pagos pendientes. Todo al día."),
    ).toBeVisible();
    expect(main.getByText("Todo el estudio · nada por revisar")).toBeVisible();
    expect(main.queryByText(/comprobante nuevo/)).toBeNull();
  });
});
