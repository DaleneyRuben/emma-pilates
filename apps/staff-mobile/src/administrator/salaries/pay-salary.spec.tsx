import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache, textVariants } from "@pilates/mobile-core";

import App from "../../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../../test-support";
import { previousDay } from "./salary-format";
import {
  allRows,
  daniela,
  homeRoutes,
  sofia,
  staffPay,
  staffPayPath,
  today,
} from "./salaries-test-support";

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

function payRoutes(approve: (init?: RequestInit) => Response, who = sofia) {
  let rows = allRows;
  const bodies: unknown[] = [];
  const routes = homeRoutes({
    [staffPayPath]: () => jsonResponse(staffPay(rows)),
    [`POST /api/v1/administrator/pay-statements/${who.statement.id}/approve`]: (init) => {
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

async function openSofia(
  routes: ReturnType<typeof homeRoutes>,
  pay = "Pagar a Sofía Mercado, Bs 450",
) {
  const screen = await render(
    <App runtime={createStaffRuntime(routeFetcher(routes), "administrator")} />,
  );
  await fireEvent.press(
    await screen.findByTestId("administrator-home-salaries", {}, { timeout: 10_000 }),
  );
  await fireEvent.press(await screen.findByRole("button", { name: pay }));
  await screen.findByRole("header", { name: /^(Sofía Mercado|Daniela Ortiz)$/ });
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
    // E-D32: «Vas a pagar», the amount, what it pays, and her QR at the side.
    const block = within(screen.getByTestId("pay-salary-block"));
    expect(block.getAllByText(/./).map((text) => text.props.children)).toEqual([
      "Vas a pagar",
      "Bs 450",
      "9 evaluaciones × Bs 50",
      "Ver QR",
    ]);
    expect(screen.getByRole("button", { name: "Cambiar monto" })).toBeOnTheScreen();
    expect(screen.queryByText("Bs 450,00")).toBeNull();
    expect(screen.getByText(/^Hoy, \S+ \d+ \S+$/)).toBeOnTheScreen();
    expect(
      screen.getByRole("button", { name: "Evaluaciones, 8 hechas · 1 faltó" }),
    ).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "QR de cobro, Ver" })).toBeOnTheScreen();
    // E-D32 (344u): one line between «Fecha del pago» and the details.
    expect(screen.getByTestId("pay-salary-details")).toHaveStyle({
      borderTopWidth: 0,
      marginTop: -10,
    });
    // Audit 2-150 (E-D32p, follow-up 339a): the button takes her to the receipt.
    expect(screen.queryByRole("button", { name: "Marcar como pagado" })).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Adjuntar comprobante" }));
    expect(await screen.findByTestId("salary-receipt-uploading")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Marcar como pagado" })).toBeDisabled();
    expect(screen.queryByText("Adjunta el comprobante para marcarlo como pagado.")).toBeNull();
  });

  it("opens her QR from the thumbnail on the hero (E-D32 → E-D36)", async () => {
    const screen = await openSofia(payRoutes(paid).routes);

    // Owner decision 344n: a cacao icon with no box on the rose card.
    expect(screen.getByTestId("pay-salary-qr-tile")).not.toHaveStyle({
      backgroundColor: "#FFFDFA",
    });
    await fireEvent.press(screen.getByRole("button", { name: "QR de cobro: Ver QR" }));
    expect(await screen.findByRole("header", { name: "Sofía Mercado" })).toBeOnTheScreen();
    expect(screen.getByText("QR de cobro")).toBeOnTheScreen();
  });

  it("marks a QR with a problem or a missing one on the hero (E-D32c, E-D32d)", async () => {
    const flagged = { ...sofia, payoutQr: "flagged" };
    const screen = await openSofia(
      homeRoutes({ [staffPayPath]: () => jsonResponse(staffPay([flagged])) }),
      "Pagar a Sofía Mercado, Bs 450, QR con problema",
    );
    expect(screen.getByRole("button", { name: "QR de cobro: Con problema" })).toBeOnTheScreen();
    await cleanup();
    clearMobileQueryCache();

    const none = { ...sofia, payoutQr: "none" };
    const again = await openSofia(
      homeRoutes({ [staffPayPath]: () => jsonResponse(staffPay([none])) }),
    );
    expect(again.getByRole("button", { name: "QR de cobro: Sin QR" })).toBeOnTheScreen();
    expect(again.getByTestId("pay-salary-qr-tile")).toHaveStyle({ borderStyle: "dashed" });
    expect(again.getByLabelText("QR de cobro, Sin subir")).toBeOnTheScreen();
  });

  it("pays with the receipt and goes back to Sueldos with the toast (E-D33, E-D34)", async () => {
    const { bodies, routes } = payRoutes(paid);
    const screen = await openSofia(routes);

    await attachReceipt(screen);
    expect(screen.queryByText(/Le avisamos/)).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Marcar como pagado" }));

    // E-D34: the toast alone, without «Le avisamos…».
    expect(await screen.findByText("Pagaste Bs 450 a Sofía")).toBeOnTheScreen();
    expect(screen.queryByText(/Le avisamos/)).toBeNull();
    expect(bodies).toEqual([{ receiptImageAssetId: "asset-receipt" }]);
    await waitFor(() =>
      expect(
        within(screen.getByTestId("salary-row-statement-sofia")).getByText("Pagado hoy"),
      ).toBeOnTheScreen(),
    );
    expect(screen.getByLabelText("Por pagar · 3 · Bs 5.270")).toBeOnTheScreen();
  });

  // Audit 2-148: attendance corrected while the screen is open changes the total.
  it("follows the salary when its total changes, and sends no amount of its own", async () => {
    let total = 45_000;
    const { bodies, routes } = payRoutes(paid);
    const screen = await openSofia({
      ...routes,
      [staffPayPath]: () =>
        jsonResponse(
          staffPay(
            allRows.map((row) =>
              row === sofia
                ? { ...sofia, statement: { ...sofia.statement, totalCentavos: total } }
                : row,
            ),
          ),
        ),
    });
    total = 50_000;
    // Opening the lines reads the salary again under Pagar sueldo.
    await fireEvent.press(screen.getByRole("button", { name: "Evaluaciones, 8 hechas · 1 faltó" }));
    await screen.findByTestId("salary-lines");
    await fireEvent.press(screen.getByRole("button", { name: /^Volver/ }));
    expect(
      await within(screen.getByTestId("pay-salary-block")).findByText("Bs 500"),
    ).toBeOnTheScreen();

    await attachReceipt(screen);
    await fireEvent.press(screen.getByRole("button", { name: "Marcar como pagado" }));
    await waitFor(() => expect(bodies).toEqual([{ receiptImageAssetId: "asset-receipt" }]));
  });

  it("pays another amount on an earlier day", async () => {
    const { bodies, routes } = payRoutes(paid);
    const screen = await openSofia(routes);
    const yesterday = previousDay(today);

    await fireEvent.press(screen.getByRole("button", { name: "Cambiar monto" }));
    // E-D32e: «Monto», the field and «Usar este monto», nothing else.
    expect(screen.getByDisplayValue("450,00")).toBeOnTheScreen();
    expect(screen.queryByText(/Si le pagas otro monto/)).toBeNull();
    expect(screen.queryByText("Volver")).toBeNull();
    await fireEvent.changeText(screen.getByTestId("salary-amount-input"), "400");
    await fireEvent.press(screen.getByTestId("salary-amount-confirm"));
    expect(
      await within(screen.getByTestId("pay-salary-block")).findByText("Bs 400"),
    ).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: /^Fecha del pago, Hoy/ }));
    // E-D32g (344u): the calendar is a closed card.
    expect(screen.getByTestId("salary-calendar")).toHaveStyle({ borderRadius: 20, borderWidth: 1 });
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
    // E-D32m: the board keeps its second line.
    expect(screen.getByText("Ya está pagado o todavía no se puede pagar.")).toBeOnTheScreen();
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

    expect(await screen.findByText("Este sueldo ya estaba pagado.")).toBeOnTheScreen();
    expect(screen.queryByText(/Pagaste/)).toBeNull();
  });

  // BE-GAPS (#445): a Bs 0 class still waiting for attendance blocks paying her.
  it("says a trainer's attendance is missing when the approval is refused for it", async () => {
    const screen = await openSofia(
      payRoutes(
        () => jsonResponse({ code: "pay_statement_attendance_pending", status: 409 }, 409),
        daniela,
      ).routes,
      "Pagar a Daniela Ortiz, Bs 1.430",
    );

    await attachReceipt(screen);
    await fireEvent.press(screen.getByRole("button", { name: "Marcar como pagado" }));

    expect(
      await screen.findByText(
        "Daniela tiene clases sin asistencia. Podrás pagar este sueldo cuando la tome.",
      ),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/Pagaste/)).toBeNull();
  });

  // BE-NUTRI-PAY: a Nutritionist's unmarked evaluations block paying her.
  it("says a nutritionist's evaluations are unmarked when the approval is refused for it", async () => {
    const screen = await openSofia(
      payRoutes(() => jsonResponse({ code: "pay_statement_attendance_pending", status: 409 }, 409))
        .routes,
    );

    await attachReceipt(screen);
    await fireEvent.press(screen.getByRole("button", { name: "Marcar como pagado" }));

    expect(
      await screen.findByText(
        "Sofía tiene evaluaciones sin marcar. Podrás pagar este sueldo cuando las marque.",
      ),
    ).toBeOnTheScreen();
  });
});
