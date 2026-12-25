import { screen, waitFor, within } from "@testing-library/react";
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
  marianaPayment,
  paymentPage,
  paymentsPath,
  pendingBadgeHandler,
  sofiaPayment,
  valeriaPayment,
} from "../test/payment-fixtures";
import { emptyPageHandlers } from "../test/page-handlers";
import {
  expectClientInitials,
  expectClientPhoto,
  herPhoto,
} from "../test/client-photo-fixtures";
import { compactCard } from "../test/compact-card";
import { renderAdmin } from "../test/render-admin";
import { signedInHandlers } from "../test/session-handlers";
import { useNarrowViewport } from "../test/viewport";
import { expectLoadingArea } from "../test/loading-area";

const reads: URLSearchParams[] = [];
// The sidebar badge's one-row read falls through to its own handler.
const paymentTable = (
  respond: (params: URLSearchParams) => Response | Promise<Response>,
) =>
  http.get(apiUrl(paymentsPath), ({ request }) => {
    const params = new URL(request.url).searchParams;
    if (params.get("pageSize") === "1") return undefined;
    reads.push(params);
    return respond(params);
  });

const statusChip = (name: string) =>
  within(screen.getByRole("group", { name: "Estado" })).getByRole("button", {
    name,
  });

const heading = () => screen.findByRole("heading", { level: 1, name: "Pagos" });
const rowOf = async (name: RegExp) =>
  (await screen.findAllByRole("cell", { name }))[0]!
    .parentElement as HTMLElement;

describe("AW28 Pagos on a desktop browser", () => {
  useMockServer();
  beforeEach(() => {
    reads.length = 0;
    server.use(...signedInHandlers());
    server.use(pendingBadgeHandler(6));
  });

  it("FIX-041 shows the Client's photo, or her initials without one", async () => {
    server.use(
      paymentTable(() =>
        jsonResponse(
          paymentPage([
            { ...luciaPayment, clientPhoto: herPhoto },
            sofiaPayment,
          ]),
        ),
      ),
    );
    renderAdmin("/dinero/pagos");

    expectClientPhoto(await rowOf(/Lucía Fernández/), "Lucía Fernández");
    expectClientInitials(await rowOf(/Sofía Guzmán/), "Sofía Guzmán", "SG");
  });

  it("lists the pending transfers first by default with the studio count", async () => {
    server.use(
      paymentTable(() =>
        jsonResponse(paymentPage([luciaPayment, sofiaPayment])),
      ),
    );
    renderAdmin("/dinero/pagos");
    await heading();

    expectLoadingArea("Cargando pagos…");
    const sofia = await rowOf(/Sofía Guzmán/);
    expect(within(sofia).getByText("Bs 500")).toBeInTheDocument();
    expect(within(sofia).queryByText(/de crédito/)).not.toBeInTheDocument();
    expect(
      within(sofia).getByText("Paquete de 8 clases · Plan · QR"),
    ).toBeInTheDocument();
    expect(within(sofia).getByText("lun 21 sept · 14:05")).toBeInTheDocument();
    // FIX-091 (W4 B): the exception pill says «Por revisar».
    expect(within(sofia).getByText("Por revisar")).toBeInTheDocument();
    const lucia = await rowOf(/Lucía Fernández/);
    expect(within(lucia).getByText("Bs 1.050")).toBeInTheDocument();
    expect(within(lucia).queryByText(/de crédito/)).not.toBeInTheDocument();
    expect(
      within(screen.getByRole("main")).getByText(
        "Todo el estudio · 6 por revisar",
      ),
    ).toBeVisible();
    expect(statusChip("Por revisar · 6")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(
      screen.getByText("Mostrando 2 de 2 pagos por revisar"),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: /Nuevo/ }),
    ).not.toBeInTheDocument();
    expect(reads[0]?.get("status")).toBe("pending");
    expect(reads[0]?.get("page")).toBe("1");
    expect(reads[0]?.has("q")).toBe(false);
  });

  it("shows every state from the Estado filter and keeps it in the address", async () => {
    server.use(
      paymentTable((params) =>
        jsonResponse(
          params.get("status") === "all"
            ? paymentPage([sofiaPayment, marianaPayment, valeriaPayment])
            : paymentPage([sofiaPayment]),
        ),
      ),
    );
    const { router, user } = renderAdmin("/dinero/pagos");
    await rowOf(/Sofía Guzmán/);

    await user.click(statusChip("Todos"));

    expect(
      within(await rowOf(/Valeria Quiroga/)).getByText("Confirmado"),
    ).toBeInTheDocument();
    expect(
      within(await rowOf(/Mariana Paz/)).getByText("Rechazado"),
    ).toBeInTheDocument();
    expect(screen.getByText("Mostrando 3 de 3 pagos")).toBeVisible();
    expect(reads.at(-1)?.get("status")).toBe("all");
    expect(router.state.matches.at(-1)?.search).toEqual({
      page: 1,
      pageSize: 20,
      status: "all",
    });
  });

  it("sends the Client search and puts it in the address", async () => {
    server.use(
      paymentTable((params) =>
        jsonResponse(
          params.get("q") === "sofia"
            ? paymentPage([sofiaPayment])
            : paymentPage([luciaPayment, sofiaPayment]),
        ),
      ),
    );
    const { router, user } = renderAdmin("/dinero/pagos?status=all&page=2");
    await rowOf(/Lucía Fernández/);

    await user.type(
      screen.getByRole("searchbox", { name: "Buscar por clienta" }),
      "sofia",
    );

    await waitFor(() =>
      expect(
        screen.queryByRole("cell", { name: /Lucía Fernández/ }),
      ).not.toBeInTheDocument(),
    );
    expect(reads.at(-1)?.get("q")).toBe("sofia");
    expect(reads.at(-1)?.get("page")).toBe("1");
    expect(router.state.matches.at(-1)?.search).toMatchObject({
      q: "sofia",
      page: 1,
    });
  });

  it("opens a pending row, never a rejected one", async () => {
    server.use(
      paymentTable(() =>
        jsonResponse(paymentPage([sofiaPayment, marianaPayment])),
      ),
      http.get(apiUrl(`${paymentsPath}/:paymentId`), () =>
        problemResponse(500, "unexpected_error"),
      ),
    );
    const { user } = renderAdmin("/dinero/pagos?status=all");

    await user.click(await rowOf(/Mariana Paz/));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Mariana Paz" }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Sofía Guzmán" }));
    expect(
      await screen.findByRole("region", { name: "Sofía Guzmán" }),
    ).toBeInTheDocument();
  });

  // FIX-091 (W4 B): a row's secondary actions live behind «⋯».
  it("reviews a pending transfer from the row's menu", async () => {
    server.use(
      paymentTable(() => jsonResponse(paymentPage([sofiaPayment]))),
      http.get(apiUrl(`${paymentsPath}/:paymentId`), () =>
        problemResponse(500, "unexpected_error"),
      ),
    );
    const { user } = renderAdmin("/dinero/pagos?status=all");

    await user.click(
      await screen.findByRole("button", { name: "Acciones de Sofía Guzmán" }),
    );
    await user.click(
      screen.getByRole("menuitem", { name: "Revisar comprobante" }),
    );

    expect(
      await screen.findByRole("region", { name: "Sofía Guzmán" }),
    ).toBeInTheDocument();
  });

  it("says when nothing is waiting for review", async () => {
    server.use(
      paymentTable(() => jsonResponse(paymentPage([], { pendingCount: 0 }))),
    );
    renderAdmin("/dinero/pagos");

    expect(
      await screen.findByText("No hay pagos pendientes. Todo al día."),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Cuando una clienta envíe un comprobante, aparece aquí.",
      ),
    ).toBeInTheDocument();
    expect(statusChip("Por revisar")).toBeVisible();
  });

  it("W4: lists every Payment after Todos when nothing waits for review", async () => {
    server.use(
      paymentTable((params) =>
        params.get("status") === "all"
          ? delay(300).then(() =>
              jsonResponse(
                paymentPage([valeriaPayment, marianaPayment], {
                  pendingCount: 0,
                }),
              ),
            )
          : jsonResponse(paymentPage([], { pendingCount: 0 })),
      ),
    );
    const { user } = renderAdmin("/dinero/pagos");
    await screen.findByText("No hay pagos pendientes. Todo al día.");

    await user.click(statusChip("Todos"));

    // The empty pending page is not «Todos»'s answer while that is on its way.
    expect(screen.queryByText("Todavía no hay pagos.")).not.toBeInTheDocument();
    expect(
      screen.queryByText("No hay pagos pendientes. Todo al día."),
    ).not.toBeInTheDocument();
    expect(await rowOf(/Valeria Quiroga/)).toBeVisible();
    expect(await rowOf(/Mariana Paz/)).toBeVisible();
    expect(screen.queryByText("Todavía no hay pagos.")).not.toBeInTheDocument();
  });

  it("says a search found no Payment, with no empty table", async () => {
    server.use(paymentTable(() => jsonResponse(paymentPage([]))));
    renderAdmin("/dinero/pagos?q=rodrigues&status=all");

    expect(
      await screen.findByText("No se encontró ningún pago."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Revisa cómo escribiste el nombre de la clienta."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Siguiente" }),
    ).not.toBeInTheDocument();
  });

  it("offers a retry when the list cannot load", async () => {
    let failing = true;
    server.use(
      paymentTable(() =>
        failing
          ? problemResponse(500, "unexpected_error")
          : jsonResponse(paymentPage([sofiaPayment])),
      ),
    );
    const { user } = renderAdmin("/dinero/pagos");

    expect(
      await screen.findByText(
        "No pudimos cargar los pagos.",
        {},
        { timeout: 5_000 },
      ),
    ).toBeInTheDocument();
    failing = false;
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await rowOf(/Sofía Guzmán/)).toBeInTheDocument();
  });

  it("tells an Administrator who lost access that the page is not theirs", async () => {
    server.use(
      paymentTable(() => problemResponse(403, "administration_access_denied")),
    );
    renderAdmin("/dinero/pagos");

    expect(
      await screen.findByText("No tienes permiso para ver esta sección."),
    ).toBeInTheDocument();
  });

  it("counts the pending transfers on Dinero in the rail", async () => {
    server.use(
      paymentTable(() => jsonResponse(paymentPage([sofiaPayment]))),
      ...emptyPageHandlers(),
    );
    renderAdmin("/clientas");

    expect(
      await screen.findByRole("link", { name: "Dinero, 6 por revisar" }),
    ).toBeInTheDocument();
  });
});

describe("AW28 Pagos without pending transfers in the sidebar", () => {
  useMockServer();
  beforeEach(() => {
    server.use(...signedInHandlers());
    server.use(pendingBadgeHandler(0));
  });

  it("shows no badge when nothing waits", async () => {
    server.use(paymentTable(() => jsonResponse(paymentPage([]))));
    renderAdmin("/dinero/pagos");
    await heading();

    expect(screen.getByRole("link", { name: /^Pagos$/ })).toBeInTheDocument();
  });
});

describe("AW28 Pagos on a narrow browser", () => {
  useMockServer();
  useNarrowViewport();
  beforeEach(() => {
    server.use(...signedInHandlers());
    server.use(pendingBadgeHandler(6));
  });

  it("keeps the filters above one labelled card per Payment", async () => {
    server.use(paymentTable(() => jsonResponse(paymentPage([sofiaPayment]))));
    renderAdmin("/dinero/pagos");

    const card = compactCard(
      (await screen.findByText("Paquete de 8 clases · Plan · QR")).closest(
        "tr",
      )!,
    );
    expect(card).toMatchObject({ compact: true, labels: 0 });
    expect(card.detail).toContain("Paquete de 8 clases");
    // RW-pagos-cel: the few to review have no search (3-A5-04).
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
    expect(statusChip("Por revisar · 6")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("asks what to do with a confirmed sale in a bottom sheet", async () => {
    server.use(paymentTable(() => jsonResponse(paymentPage([valeriaPayment]))));
    const { user } = renderAdmin("/dinero/pagos?status=confirmed");

    await user.click(
      await screen.findByRole("button", { name: "Valeria Quiroga" }),
    );
    const sheet = await screen.findByRole("dialog", {
      name: "Valeria Quiroga",
    });
    await user.click(
      within(sheet).getByRole("button", { name: "Anular venta" }),
    );

    expect(
      await screen.findByRole("alertdialog", {
        name: "¿Anular la venta de Valeria Quiroga?",
      }),
    ).toBeVisible();
  });
});
