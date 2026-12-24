import { screen, within } from "@testing-library/react";
import { http } from "msw";
import { centro } from "../../test/booking-handlers";
import {
  apiUrl,
  jsonResponse,
  problemResponse,
  server,
  useMockServer,
} from "../../test/msw";
import { compactCard, findListRow } from "../../test/compact-card";
import { renderAdmin } from "../../test/render-admin";
import { signedInHandlers } from "../../test/session-handlers";
import { useNarrowViewport } from "../../test/viewport";
import { boliviaMonth, formatMonth } from "../../lib/bolivia-time";

const cashClosesPath = "/api/v1/administrator/cash-closes";
const reads: URLSearchParams[] = [];
const history = (respond: (params: URLSearchParams) => Response) =>
  http.get(apiUrl(cashClosesPath), ({ request }) => {
    const params = new URL(request.url).searchParams;
    reads.push(params);
    return respond(params);
  });

const close = (
  businessDate: string,
  values: {
    expectedCentavos: number;
    countedCentavos: number;
    adjustmentCentavos?: number;
    note?: string | null;
    explanation?: { reason: string; detail: string | null };
    unexplained?: boolean;
  },
) => ({
  id: `close-${businessDate}`,
  branchId: centro.id,
  businessDate,
  expectedCentavos: values.expectedCentavos,
  cashPaymentCount: 3,
  countedCentavos: values.countedCentavos,
  differenceCentavos: values.countedCentavos - values.expectedCentavos,
  note: values.note ?? null,
  // 19:05 in Bolivia.
  closedAt: `${businessDate}T23:05:00.000Z`,
  closedByName: "Camila Rojas",
  adjustmentCentavos: values.adjustmentCentavos ?? 0,
  explanation:
    values.explanation === undefined
      ? null
      : {
          id: `explanation-${businessDate}`,
          explainedAt: `${businessDate}T23:06:00.000Z`,
          explainedByName: "Camila Rojas",
          ...values.explanation,
        },
  unexplained: values.unexplained ?? false,
});

const october = {
  branchId: centro.id,
  month: "2026-10",
  missingDays: 1,
  days: [
    {
      businessDate: "2026-10-24",
      status: "open",
      cashSalesCentavos: 15_000,
      cashPaymentCount: 1,
      close: null,
    },
    {
      businessDate: "2026-10-23",
      status: "closed",
      cashSalesCentavos: 52_000,
      cashPaymentCount: 3,
      close: close("2026-10-23", {
        expectedCentavos: 52_000,
        countedCentavos: 51_000,
        note: "Faltó cambio para un billete de 200",
      }),
    },
    {
      businessDate: "2026-10-22",
      status: "missing",
      cashSalesCentavos: 30_000,
      cashPaymentCount: 2,
      close: null,
    },
    {
      businessDate: "2026-10-21",
      status: "closed",
      cashSalesCentavos: 51_000,
      cashPaymentCount: 3,
      close: close("2026-10-21", {
        expectedCentavos: 76_000,
        countedCentavos: 76_000,
        adjustmentCentavos: -25_000,
      }),
    },
    {
      businessDate: "2026-10-20",
      status: "closed",
      cashSalesCentavos: 25_000,
      cashPaymentCount: 1,
      close: close("2026-10-20", {
        expectedCentavos: 25_000,
        countedCentavos: 25_500,
        note: "Sobró una moneda de 5",
      }),
    },
  ],
};

const explained = (
  day: string,
  countedCentavos: number,
  values: Partial<Parameters<typeof close>[1]>,
) => ({
  businessDate: `2026-11-${day}`,
  status: "closed",
  cashSalesCentavos: 85_000,
  cashPaymentCount: 3,
  close: close(`2026-11-${day}`, {
    expectedCentavos: 85_000,
    countedCentavos,
    ...values,
  }),
});

// 17B: what was said of each difference, in the server's codes.
const november = {
  branchId: centro.id,
  month: "2026-11",
  missingDays: 0,
  days: [
    explained("25", 84_000, {
      explanation: { reason: "wrong_change", detail: null },
    }),
    explained("24", 85_550, { unexplained: true }),
    explained("23", 84_800, { note: "Faltaron 2 Bs de cambio" }),
    explained("20", 85_000, {}),
    explained("19", 80_000, {
      explanation: { reason: "other", detail: "Pagué un taxi" },
      note: "Una nota de antes",
    }),
    explained("18", 80_000, {
      explanation: { reason: "paid_from_drawer", detail: null },
    }),
    explained("17", 86_000, {
      explanation: { reason: "overcharged", detail: null },
    }),
    explained("16", 86_000, {
      explanation: { reason: "unrecorded_payment", detail: null },
    }),
    explained("13", 86_000, {
      explanation: { reason: "unknown", detail: null },
    }),
  ],
};

const heading = () => screen.findByRole("heading", { level: 1, name: "Caja" });
const rowOf = async (date: string) =>
  (await screen.findByRole("cell", { name: date }))
    .parentElement as HTMLElement;

describe("AW151 Cierres de caja on a desktop browser", () => {
  useMockServer();
  beforeEach(() => {
    reads.length = 0;
    server.use(...signedInHandlers());
  });

  it("opens on the current Bolivia month of the selected Branch under «Caja»", async () => {
    server.use(
      history(() =>
        jsonResponse({
          ...october,
          month: boliviaMonth(),
          missingDays: 0,
          days: [],
        }),
      ),
    );
    renderAdmin("/dinero/caja");
    await heading();

    expect(
      await screen.findByText(
        "No hubo ventas en efectivo ni cierres en este mes.",
      ),
    ).toBeVisible();
    expect(
      screen.getByText("Prueba con otro mes o con otra sucursal."),
    ).toBeVisible();
    expect(screen.getByText(formatMonth(boliviaMonth()))).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Mes siguiente" }),
    ).toBeDisabled();
    expect(
      within(screen.getByRole("main")).getByText(`Sucursal ${centro.name}`),
    ).toBeVisible();
    expect(reads[0]?.get("month")).toBe(boliviaMonth());
    expect(reads[0]?.get("branchId")).toBe(centro.id);
    expect(screen.getByRole("link", { name: "Caja" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(
      screen.queryByRole("button", { name: /Nuevo|Registrar|Cerrar/ }),
    ).toBeNull();
  });

  it("names the voided cash sales still in the day's expected cash (FIX-004)", async () => {
    server.use(
      history(() =>
        jsonResponse({
          ...october,
          missingDays: 0,
          days: [
            {
              businessDate: "2026-10-23",
              status: "closed",
              cashSalesCentavos: 52_000,
              cashPaymentCount: 3,
              voidedCashCentavos: 29_000,
              close: close("2026-10-23", {
                expectedCentavos: 52_000,
                countedCentavos: 52_000,
              }),
            },
          ],
        }),
      ),
    );
    renderAdmin("/dinero/caja?month=2026-10");

    const day = await rowOf("vie 23 oct");
    expect(
      screen.getByText(
        "vie 23 oct · Ventas anuladas (efectivo en caja): Bs 290",
      ),
    ).toBeVisible();
    expect(within(day).getAllByText("Bs 520")).toHaveLength(2);
  });

  it("lists the month's days with their status, highlighting differences and flagging days left unclosed", async () => {
    server.use(history(() => jsonResponse(october)));
    renderAdmin("/dinero/caja?month=2026-10");

    expect(
      await screen.findByText("1 día con ventas en efectivo sin cierre."),
    ).toBeVisible();
    expect(
      screen.getByText(/Revisa con la asistente qué pasó esos días\./),
    ).toBeVisible();

    const short = await rowOf("vie 23 oct");
    expect(within(short).getByText("Cerrada")).toBeVisible();
    expect(within(short).getByRole("cell", { name: "Bs 520" })).toBeVisible();
    expect(within(short).getByRole("cell", { name: "Bs 510" })).toBeVisible();
    expect(within(short).getByText("−Bs 10")).toHaveClass("text-peligro");
    expect(short).toHaveAttribute("data-difference", "short");
    // FIX-088: every row keeps the same ground; the figure carries the color.
    expect(short.className).not.toMatch(/bg-texto|bg-texto/);
    expect(within(short).getByText("Camila Rojas · 19:05")).toBeVisible();
    expect(
      within(short).getByText("Faltó cambio para un billete de 200"),
    ).toBeVisible();

    const missing = await rowOf("jue 22 oct");
    expect(within(missing).getByText("Sin cierre")).toBeVisible();
    expect(within(missing).getByRole("cell", { name: "Bs 300" })).toBeVisible();
    expect(missing).not.toHaveAttribute("data-difference");

    const adjusted = await rowOf("mié 21 oct");
    expect(within(adjusted).getByText("Bs 0")).toBeVisible();
    expect(within(adjusted).getByText("−Bs 250")).toBeVisible();
    expect(
      screen.getByText(
        "mié 21 oct · Una venta registrada después del cierre cambió las ventas del día.",
      ),
    ).toBeVisible();

    const over = await rowOf("mar 20 oct");
    expect(within(over).getByText("+Bs 5")).not.toHaveClass("text-peligro");
    expect(over).toHaveAttribute("data-difference", "over");
    expect(over.className).not.toMatch(/bg-texto|bg-texto/);

    expect(
      within(await rowOf("sáb 24 oct")).getByText("Abierta"),
    ).toBeVisible();
    expect(
      screen.getByText(
        "5 días con ventas en efectivo · 3 cerrados · 1 sin cierre",
      ),
    ).toBeVisible();
  });

  it("moves to the previous month in the address", async () => {
    server.use(history(() => jsonResponse(october)));
    const { user } = renderAdmin("/dinero/caja?month=2026-10");
    await rowOf("vie 23 oct");

    await user.click(screen.getByRole("button", { name: "Mes anterior" }));

    await screen.findByText(formatMonth("2026-09"));
    expect(reads.at(-1)?.get("month")).toBe("2026-09");
  });

  it("says when the history cannot load", async () => {
    server.use(history(() => problemResponse(500, "server_error")));
    renderAdmin("/dinero/caja?month=2026-10");

    expect(
      await screen.findByText(/No pudimos cargar los cierres de caja/),
    ).toBeVisible();
  });
});

describe("AW151 Cierres de caja on a narrow browser", () => {
  useMockServer();
  useNarrowViewport();
  beforeEach(() => {
    server.use(...signedInHandlers());
  });

  it("labels each figure so the rows read as cards", async () => {
    server.use(history(() => jsonResponse(october)));
    renderAdmin("/dinero/caja?month=2026-10");

    const short = await findListRow("vie 23 oct");
    const card = compactCard(short);
    expect(card).toMatchObject({ compact: true, labels: 0 });
    expect(card.detail).toContain("contado Bs 510");
    expect(card.detail).toContain("diferencia −Bs 10");
  });
});

describe("17B: what happened with a difference, on a desktop browser", () => {
  useMockServer();
  beforeEach(() => {
    server.use(...signedInHandlers());
    server.use(history(() => jsonResponse(november)));
  });

  it("says it in Nota, or that nobody explained it", async () => {
    renderAdmin("/dinero/caja?month=2026-11");
    await rowOf("mié 25 nov");

    const notes = screen
      .getAllByRole("row")
      .slice(1)
      .map((row) => row.lastElementChild?.textContent);
    expect(notes).toEqual([
      "Di mal el cambio",
      "Sin explicar",
      "Faltaron 2 Bs de cambio",
      "—",
      "Pagué un taxi",
      "Pagué algo con la caja",
      "Cobré de más",
      "Falta registrar un cobro",
      "No sé qué pasó",
    ]);
    expect(
      within(await rowOf("mar 24 nov")).getByText("Cerrada"),
    ).toBeVisible();
  });
});

describe("17B: what happened with a difference, on a narrow browser", () => {
  useMockServer();
  useNarrowViewport();
  beforeEach(() => {
    server.use(...signedInHandlers());
    server.use(history(() => jsonResponse(november)));
  });

  it("puts the answer after who closed, and «Sin explicar» for «Cerrada»", async () => {
    renderAdmin("/dinero/caja?month=2026-11");

    const said = await findListRow("mié 25 nov");
    expect(said).toHaveTextContent("Camila Rojas · 19:05 · Di mal el cambio");
    expect(within(said).getByText("Cerrada")).toBeVisible();

    const silent = await findListRow("mar 24 nov");
    expect(within(silent).getByText("Sin explicar")).toBeVisible();
    expect(within(silent).queryByText("Cerrada")).toBeNull();
  });

  // A reason of a newer server is no text here, and leaves no loose « · ».
  it("falls back to the note, or to nothing, for a reason it does not know", async () => {
    const newer = { reason: "something_newer", detail: null };
    server.use(
      history(() =>
        jsonResponse({
          ...november,
          days: [
            explained("25", 84_000, { explanation: newer }),
            explained("24", 84_000, { explanation: newer, note: "Faltó" }),
          ],
        }),
      ),
    );
    renderAdmin("/dinero/caja?month=2026-11");

    expect(compactCard(await findListRow("mié 25 nov")).detail).toMatch(
      /Camila Rojas · 19:05$/,
    );
    expect(compactCard(await findListRow("mar 24 nov")).detail).toMatch(
      /19:05 · Faltó$/,
    );
  });
});
