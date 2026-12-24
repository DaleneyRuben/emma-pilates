import type { PaymentReviewDto } from "@pilates/api-contracts";
import { fireEvent, screen, within } from "@testing-library/react";
import { delay, http } from "msw";
import {
  apiUrl,
  jsonResponse,
  problemResponse,
  server,
  useMockServer,
} from "../test/msw";
import {
  luciaPayment,
  paymentPage,
  paymentsPath,
  reviewOf,
  sofiaPayment,
} from "../test/payment-fixtures";
import { renderAdmin } from "../test/render-admin";
import { signedInHandlers } from "../test/session-handlers";
import { useNarrowViewport } from "../test/viewport";
import { expectLoadingArea } from "../test/loading-area";

const reviewReads: string[] = [];
const handlers = (
  respond: (paymentId: string) => Response | Promise<Response>,
) => [
  http.get(apiUrl(paymentsPath), () =>
    jsonResponse(paymentPage([sofiaPayment, luciaPayment])),
  ),
  http.get(apiUrl(`${paymentsPath}/:paymentId`), ({ params }) => {
    reviewReads.push(String(params.paymentId));
    return respond(String(params.paymentId));
  }),
];
const reviews: Record<string, PaymentReviewDto> = {
  [sofiaPayment.id]: reviewOf(sofiaPayment),
  [luciaPayment.id]: reviewOf(luciaPayment),
};
const answerReviews = () =>
  handlers((paymentId) => jsonResponse(reviews[paymentId] ?? {}));

const open = async (name: string, role = "region") => {
  const rendered = renderAdmin("/dinero/pagos");
  await rendered.user.click(await screen.findByRole("button", { name }));
  return {
    ...rendered,
    panel: await screen.findByRole(role, {
      name: role === "region" ? name : "Revisar pago",
    }),
  };
};

const rowOf = (panel: HTMLElement, label: string) =>
  within(panel).getByText(label, { selector: "dt" }).parentElement;

describe("AW29 Revisar pago on a desktop browser", () => {
  useMockServer();
  beforeEach(() => {
    reviewReads.length = 0;
    server.use(...signedInHandlers());
  });

  it("shows the receipt, the amount and the rows to check together", async () => {
    server.use(...answerReviews());
    const { panel } = await open("Sofía Guzmán");

    expect(panel).toHaveAttribute("data-presentation", "detail-column");
    expect(await within(panel).findByText("Monto a verificar")).toBeVisible();
    // The Client is the panel's title and the Plan its line.
    expect(within(panel).getByText("Paquete de 8 clases")).toBeVisible();
    expect(within(panel).getByText("Bs 500")).toBeInTheDocument();
    expect(rowOf(panel, "Enviado")).toHaveTextContent("lun 21 sept · 14:05");
    expect(within(panel).queryByText(/Comprobante|Transferencia/)).toBeNull();
    expect(panel.querySelector('img[src^="/ilustraciones"]')).toBeNull();
    const receipt = within(panel).getByRole("img", {
      name: "Comprobante de Sofía Guzmán",
    });
    expect(receipt).toHaveAttribute(
      "src",
      `${paymentsPath}/${sofiaPayment.id}/receipt`,
    );
    expect(
      within(panel).getByRole("button", { name: "Confirmar pago" }),
    ).toBeEnabled();
    expect(
      within(panel).getByRole("button", { name: "Rechazar" }),
    ).toBeEnabled();
    expect(reviewReads).toEqual([sofiaPayment.id]);
  });

  it("names whom the invoice is for, or says she did not ask for one", async () => {
    server.use(
      ...handlers((paymentId) =>
        jsonResponse(
          paymentId === sofiaPayment.id
            ? reviewOf(sofiaPayment, {
                invoiceData: { taxId: "4567812", name: "Sofía Guzmán Rojas" },
              })
            : reviewOf(luciaPayment, { invoiceData: null }),
        ),
      ),
    );
    const { panel, user } = await open("Sofía Guzmán");

    await within(panel).findByText("Monto a verificar");
    expect(rowOf(panel, "NIT o CI")).toHaveTextContent("4567812");
    expect(rowOf(panel, "Factura a nombre de")).toHaveTextContent(
      "Sofía Guzmán Rojas",
    );
    expect(within(panel).queryByText("Por emitir")).toBeNull();
    expect(within(panel).queryByText(/Podrás subir la factura/)).toBeNull();

    await user.click(
      screen.getByRole("button", { name: luciaPayment.clientName }),
    );
    const next = await screen.findByRole("region", {
      name: luciaPayment.clientName,
    });
    await within(next).findByText("Monto a verificar");
    expect(rowOf(next, "Factura")).toHaveTextContent("No la pidió");
  });

  it("scrolls a very long receipt at a width that reads", async () => {
    server.use(...answerReviews());
    const { panel, user } = await open("Sofía Guzmán");
    await user.click(
      await within(panel).findByRole("button", { name: "Ver en grande" }),
    );
    const image = await screen.findByRole("img", {
      name: "Comprobante de Sofía Guzmán, ampliado",
    });
    const size = (width: number, height: number) => {
      Object.defineProperty(image, "naturalWidth", {
        configurable: true,
        value: width,
      });
      Object.defineProperty(image, "naturalHeight", {
        configurable: true,
        value: height,
      });
      fireEvent.load(image);
    };

    size(1170, 2532);
    expect(image).not.toHaveAttribute("data-long");
    size(1170, 8400);
    expect(image).toHaveAttribute("data-long");
  });

  it("narrows the list beside the panel: no circles, no «Por revisar»", async () => {
    server.use(...answerReviews());
    await open("Sofía Guzmán");

    const list = screen.getByRole("table");
    expect(within(list).queryByText("Por revisar")).toBeNull();
    expect(list.querySelector("[data-part=avatar]")).toBeNull();
    expect(within(list).getAllByText("Paquete de 8 clases")[0]).toBeVisible();
    expect(within(list).queryByText(/· QR/)).toBeNull();
  });

  // «Todos» mixes QR and cash, so there the way of paying is not lost.
  it("keeps how each one was paid beside the panel in «Todos»", async () => {
    server.use(
      http.get(apiUrl(paymentsPath), () =>
        jsonResponse(
          paymentPage([
            sofiaPayment,
            { ...luciaPayment, method: "cash", state: "confirmed" },
          ]),
        ),
      ),
      ...answerReviews(),
    );
    const { user } = renderAdmin("/dinero/pagos?status=all");
    await user.click(
      await screen.findByRole("button", { name: "Sofía Guzmán" }),
    );
    await screen.findByRole("region", { name: "Sofía Guzmán" });

    const list = within(screen.getByRole("table"));
    expect(list.getByText(/· QR$/)).toBeVisible();
    expect(list.getByText(/· Efectivo$/)).toBeVisible();
  });

  it("never shows Credit lines, even on a Payment from before Credit was retired (PAY-005)", async () => {
    server.use(...answerReviews());
    const { panel } = await open("Sofía Guzmán");

    expect(await within(panel).findByText("Bs 500")).toBeInTheDocument();
    expect(
      within(panel).queryByText("Crédito aplicado"),
    ).not.toBeInTheDocument();
    expect(
      within(panel).queryByText("Precio del plan"),
    ).not.toBeInTheDocument();
  });

  it("says it is loading while the Payment is on its way", async () => {
    server.use(
      ...handlers(async (paymentId) => {
        await delay(200);
        return jsonResponse(reviews[paymentId] ?? {});
      }),
    );
    const { panel } = await open("Sofía Guzmán");

    expectLoadingArea("Cargando el pago…", within(panel));
    expect(await within(panel).findByText("Monto a verificar")).toBeVisible();
  });

  it("enlarges the receipt above the panel and returns to it unchanged", async () => {
    server.use(...answerReviews());
    const { panel, user } = await open("Sofía Guzmán");

    await user.click(
      await within(panel).findByRole("button", { name: "Ver en grande" }),
    );
    const viewer = await screen.findByRole("dialog", {
      name: "Comprobante ampliado",
    });
    expect(
      within(viewer).getByRole("img", {
        name: "Comprobante de Sofía Guzmán, ampliado",
      }),
    ).toHaveAttribute("src", `${paymentsPath}/${sofiaPayment.id}/receipt`);
    expect(
      within(viewer).queryByRole("button", { name: "Confirmar pago" }),
    ).not.toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(
      screen.queryByRole("dialog", { name: "Comprobante ampliado" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Sofía Guzmán" }),
    ).toBeInTheDocument();

    await user.click(
      within(panel).getByRole("img", { name: "Comprobante de Sofía Guzmán" }),
    );
    const again = await screen.findByRole("dialog", {
      name: "Comprobante ampliado",
    });
    await user.click(within(again).getByRole("button", { name: "Cerrar" }));
    expect(
      screen.getByRole("region", { name: "Sofía Guzmán" }),
    ).toBeInTheDocument();
  });

  it("says a receipt that was never attached is not here yet", async () => {
    server.use(
      ...handlers(() =>
        jsonResponse(
          reviewOf(sofiaPayment, { receipt: null, receiptUrl: null }),
        ),
      ),
    );
    const { panel } = await open("Sofía Guzmán");

    expect(
      await within(panel).findByText("Todavía no hay comprobante."),
    ).toBeInTheDocument();
  });

  it("says a receipt that is no longer kept cannot be shown", async () => {
    server.use(
      ...handlers(() =>
        jsonResponse(
          reviewOf(sofiaPayment, {
            receipt: {
              imageAssetId: "11111111-1111-4111-8111-111111111111",
              mediaType: "image/jpeg",
            },
            receiptUrl: null,
          }),
        ),
      ),
    );
    const { panel } = await open("Sofía Guzmán");

    expect(
      await within(panel).findByText("El comprobante ya no está disponible."),
    ).toBeInTheDocument();
    expect(within(panel).queryByRole("img")).not.toBeInTheDocument();
    expect(
      within(panel).queryByRole("button", { name: "Ver en grande" }),
    ).not.toBeInTheDocument();
  });

  it("asks the backend again when the receipt image cannot be read", async () => {
    server.use(...answerReviews());
    const { panel, user } = await open("Sofía Guzmán");

    fireEvent.error(
      await within(panel).findByRole("img", {
        name: "Comprobante de Sofía Guzmán",
      }),
    );
    expect(
      await within(panel).findByText("No pudimos mostrar el comprobante."),
    ).toBeInTheDocument();
    expect(
      within(panel).queryByRole("button", { name: "Ver en grande" }),
    ).not.toBeInTheDocument();

    await user.click(within(panel).getByRole("button", { name: "Reintentar" }));

    expect(
      await within(panel).findByRole("img", {
        name: "Comprobante de Sofía Guzmán",
      }),
    ).toBeInTheDocument();
    expect(reviewReads).toEqual([sofiaPayment.id, sofiaPayment.id]);
  });

  it("shows a Payment someone else already decided without its actions", async () => {
    server.use(
      ...handlers(() =>
        jsonResponse(
          reviewOf(sofiaPayment, {
            state: "confirmed",
            decidedAt: "2026-09-21T19:00:00.000Z",
          }),
        ),
      ),
    );
    const { panel } = await open("Sofía Guzmán");

    expect(
      await within(panel).findByText("Otra persona ya decidió este pago."),
    ).toBeInTheDocument();
    expect(rowOf(panel, "Estado")).toHaveTextContent("Confirmado");
    expect(within(panel).queryByText("Motivo")).toBeNull();
    expect(
      within(panel).queryByRole("button", { name: "Confirmar pago" }),
    ).not.toBeInTheDocument();
    expect(
      within(panel).queryByRole("button", { name: "Rechazar" }),
    ).not.toBeInTheDocument();
  });

  it("names the reason of a rejection someone else already made", async () => {
    server.use(
      ...handlers(() =>
        jsonResponse(
          reviewOf(sofiaPayment, {
            state: "rejected",
            decidedAt: "2026-09-21T19:00:00.000Z",
            rejectionReason: "El monto no coincide.",
          }),
        ),
      ),
    );
    const { panel } = await open("Sofía Guzmán");

    expect(await within(panel).findByText("Rechazado")).toBeInTheDocument();
    expect(within(panel).getByText("Motivo")).toBeInTheDocument();
    expect(
      within(panel).getByText("El monto no coincide."),
    ).toBeInTheDocument();
  });

  it("offers a retry when the Payment cannot load and says when it is gone", async () => {
    let answer = () => problemResponse(500, "unexpected_error");
    server.use(...handlers(() => answer()));
    const { panel, user } = await open("Sofía Guzmán");

    expect(
      await within(panel).findByText(
        "No pudimos cargar el pago.",
        {},
        { timeout: 5_000 },
      ),
    ).toBeInTheDocument();

    answer = () => problemResponse(404, "payment_not_found");
    await user.click(within(panel).getByRole("button", { name: "Reintentar" }));
    expect(
      await within(panel).findByText(
        "Este pago ya no existe. Cierra el panel y vuelve a abrir la lista.",
      ),
    ).toBeInTheDocument();
  });
});

describe("AW29 Revisar pago on a narrow browser", () => {
  useMockServer();
  useNarrowViewport();
  beforeEach(() => server.use(...signedInHandlers()));

  it("fills the screen and enlarges the receipt as a full-screen sheet", async () => {
    server.use(...answerReviews());
    const { panel, user } = await open("Sofía Guzmán", "dialog");

    expect(panel).toHaveAttribute("data-presentation", "full-screen");
    await user.click(
      await within(panel).findByRole("button", { name: "Ver en grande" }),
    );
    expect(
      await screen.findByRole("dialog", { name: "Comprobante ampliado" }),
    ).toHaveAttribute("data-presentation", "full-screen");
  });
});
