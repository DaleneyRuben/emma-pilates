import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache, textVariants } from "@pilates/mobile-core";

import App from "../../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../../test-support";
import { previousDay } from "./salary-format";
import { allRows, homeRoutes, sofia, staffPay, staffPayPath, today } from "./salaries-test-support";

jest.setTimeout(20_000);

type Uploading = (state: { localUri: string; progress: number }) => void;
const mockUpload: { finish: () => void } = { finish: () => undefined };
jest.mock("../../assistant/load-receipt-upload", () => ({
  loadReceiptUpload: async () => ({
    chooseTransferReceipt: (_fetcher: unknown, source: unknown, onUploading: Uploading) => {
      if (source !== "library") throw new Error("the gallery only");
      onUploading({ localUri: "file:///receipt.jpg", progress: 0.4 });
      return new Promise((resolve) => {
        mockUpload.finish = () => resolve({ imageAssetId: "asset-receipt" });
      });
    },
  }),
}));

function payRoutes(approve: (init?: RequestInit) => Response) {
  let rows = allRows;
  const bodies: unknown[] = [];
  const routes = homeRoutes({
    [staffPayPath]: () => jsonResponse(staffPay(rows)),
    "POST /api/v1/administrator/pay-statements/statement-sofia/approve": (init) => {
      bodies.push(JSON.parse(String(init?.body)));
      const answer = approve(init);
      if (answer.status === 200) {
        rows = allRows.map((row) =>
          row === sofia
            ? { ...sofia, standing: "paid", paidOn: today, paidAmountCentavos: 45_000 }
            : row,
        );
      }
      return answer;
    },
  });
  return { bodies, routes };
}

async function openSofia(routes: ReturnType<typeof homeRoutes>) {
  const screen = await render(
    <App runtime={createStaffRuntime(routeFetcher(routes), "administrator")} />,
  );
  await fireEvent.press(
    await screen.findByTestId("administrator-home-salaries", {}, { timeout: 10_000 }),
  );
  await fireEvent.press(
    await screen.findByRole("button", { name: "Pagar a Sofía Mercado, Bs 450" }),
  );
  await screen.findByRole("header", { name: "Sofía Mercado" });
  return screen;
}

async function attachReceipt(screen: Awaited<ReturnType<typeof openSofia>>) {
  await fireEvent.press(screen.getByRole("button", { name: "Comprobante, Adjuntar" }));
  expect(await screen.findByTestId("salary-receipt-uploading")).toBeOnTheScreen();
  // Audit SD-16 (E-D32j): the percent sits beside the bar, in secundario.
  expect(within(screen.getByTestId("receipt-uploading-bar")).getByText("40 %")).toHaveStyle(
    textVariants.secundario,
  );
  await act(async () => mockUpload.finish());
  expect(await screen.findByRole("button", { name: "Comprobante, Adjunto" })).toBeOnTheScreen();
}

const paid = () => jsonResponse({ ...sofia.statement, state: "approved" });

// E-D32–E-D34 (owner, 2026-11-28): the Administrator pays a salary with its
// receipt, the amount and the day she chooses, and the person paid hears it.
describe("Pagar un sueldo", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("shows what she will pay and waits for the receipt (E-D32)", async () => {
    const screen = await openSofia(payRoutes(paid).routes);

    // E-D32a: the eyebrow is plain small caps over her name, no capsule.
    expect(screen.getByText("Nutricionista · noviembre")).toBeOnTheScreen();
    expect(screen.queryByTestId("screen-header-eyebrow-capsule")).toBeNull();
    // E-D32a: «Vas a pagar», the amount, then what it pays.
    const block = within(screen.getByTestId("pay-salary-block"));
    expect(block.getAllByText(/./).map((text) => text.props.children)).toEqual([
      "Vas a pagar",
      "Bs 450",
      "9 evaluaciones × Bs 50",
    ]);
    expect(screen.getByRole("button", { name: "Monto, Bs 450,00, Cambiar" })).toBeOnTheScreen();
    expect(screen.getByText(/^Hoy, \S+ \d+ \S+$/)).toBeOnTheScreen();
    expect(
      screen.getByRole("button", { name: "Evaluaciones, 8 hechas · 1 no vino" }),
    ).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "QR de cobro, Ver" })).toBeOnTheScreen();
    const button = screen.getByRole("button", { name: "Marcar como pagado" });
    expect(button).toBeDisabled();
    expect(screen.getByText("Adjunta el comprobante para marcarlo como pagado.")).toBeOnTheScreen();
  });

  it("pays with the receipt and goes back to Sueldos with the toast (E-D33, E-D34)", async () => {
    const { bodies, routes } = payRoutes(paid);
    const screen = await openSofia(routes);

    await attachReceipt(screen);
    expect(screen.getByText("Le avisamos a Sofía y lo ve en Mis pagos.")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Marcar como pagado" }));

    expect(await screen.findByText("Pagaste Bs 450 a Sofía")).toBeOnTheScreen();
    expect(screen.getByText("Le avisamos y ya lo ve en Mis pagos")).toBeOnTheScreen();
    expect(bodies).toEqual([{ receiptImageAssetId: "asset-receipt" }]);
    await waitFor(() =>
      expect(
        within(screen.getByTestId("salary-row-statement-sofia")).getByText("Pagado hoy"),
      ).toBeOnTheScreen(),
    );
    expect(screen.getByLabelText("Por pagar · 3 · Bs 5.270 en total")).toBeOnTheScreen();
  });

  it("pays another amount on an earlier day", async () => {
    const { bodies, routes } = payRoutes(paid);
    const screen = await openSofia(routes);
    const yesterday = previousDay(today);

    await fireEvent.press(screen.getByRole("button", { name: "Monto, Bs 450,00, Cambiar" }));
    // E41: the sheet asks its question on screen.
    expect(screen.getByText("¿Cuánto le pagas?")).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByTestId("salary-amount-input"), "400");
    await fireEvent.press(screen.getByTestId("salary-amount-confirm"));
    expect(
      await screen.findByRole("button", { name: "Monto, Bs 400,00, Cambiar" }),
    ).toBeOnTheScreen();
    expect(within(screen.getByTestId("pay-salary-block")).getByText("Bs 400")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: /^Fecha del pago, Hoy/ }));
    // The sheet offers the current month only.
    if (yesterday.slice(0, 7) !== today.slice(0, 7)) return;
    await fireEvent.press(screen.getByTestId(`calendar-day-${yesterday}`));
    await fireEvent.press(screen.getByTestId("salary-date-confirm"));
    expect(
      await screen.findByRole("button", { name: /^Fecha del pago, Ayer, / }),
    ).toBeOnTheScreen();

    await attachReceipt(screen);
    await fireEvent.press(screen.getByRole("button", { name: "Marcar como pagado" }));

    expect(await screen.findByText("Pagaste Bs 400 a Sofía")).toBeOnTheScreen();
    expect(bodies).toEqual([
      { receiptImageAssetId: "asset-receipt", amountCentavos: 40_000, paidOn: yesterday },
    ]);
  });

  it("refuses a day after today in the date sheet", async () => {
    const screen = await openSofia(payRoutes(paid).routes);

    await fireEvent.press(screen.getByRole("button", { name: /^Fecha del pago, Hoy/ }));
    const tomorrow = new Date(`${today}T12:00:00.000Z`);
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
    const day = tomorrow.toISOString().slice(0, 10);
    if (day.slice(0, 7) !== today.slice(0, 7)) return;
    await fireEvent.press(screen.getByTestId(`calendar-day-${day}`));

    expect(screen.getByText("El pago no puede tener una fecha futura.")).toBeOnTheScreen();
  });

  it("says why the payment was refused and stays", async () => {
    const screen = await openSofia(
      payRoutes(() => jsonResponse({ code: "pay_statement_month_open", status: 409 }, 409)).routes,
    );

    await attachReceipt(screen);
    await fireEvent.press(screen.getByRole("button", { name: "Marcar como pagado" }));

    expect(
      await screen.findByText("Este sueldo todavía no se puede pagar: su mes sigue abierto."),
    ).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Sofía Mercado" })).toBeOnTheScreen();
  });

  // Review: another Administrator paid her first; never a «Pagaste» toast.
  it("draws the side figure once the salary is no longer to pay (E-D32m)", async () => {
    let paidMeanwhile = false;
    const paidRows = allRows.map((row) =>
      row === sofia
        ? { ...sofia, standing: "paid", paidOn: today, paidAmountCentavos: 45_000 }
        : row,
    );
    const routes = homeRoutes({
      [staffPayPath]: () => jsonResponse(staffPay(paidMeanwhile ? paidRows : allRows)),
    });
    const screen = await render(
      <App runtime={createStaffRuntime(routeFetcher(routes), "administrator")} />,
    );
    await fireEvent.press(
      await screen.findByTestId("administrator-home-salaries", {}, { timeout: 10_000 }),
    );
    const pay = await screen.findByRole("button", { name: "Pagar a Sofía Mercado, Bs 450" });
    paidMeanwhile = true;
    await fireEvent.press(pay);

    expect(await screen.findByText("Este sueldo no está por pagar")).toBeOnTheScreen();
    expect(screen.getByTestId("empty-state-illustration")).toHaveStyle({ height: 148 });
    expect(
      screen.queryByTestId("empty-state-icon-check", { includeHiddenElements: true }),
    ).toBeNull();
  });

  it("says she was already paid when someone else paid her first", async () => {
    const screen = await openSofia(
      payRoutes(() => jsonResponse({ code: "pay_statement_already_paid", status: 409 }, 409))
        .routes,
    );

    await attachReceipt(screen);
    await fireEvent.press(screen.getByRole("button", { name: "Marcar como pagado" }));

    expect(
      await screen.findByText("Este sueldo ya estaba pagado. Vuelve a Sueldos para verlo."),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/Pagaste/)).toBeNull();
  });
});
