import { clearMobileQueryCache } from "@pilates/mobile-core";
import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { Dimensions, StyleSheet } from "react-native";

import { jsonResponse } from "../test-support";
import { gabrielaDecember, gabrielaMonths } from "./earnings/month-earnings-test-support";
import { openMyPay, pinPayDay, trainerProfile } from "./staff-pay-test-support";

jest.setTimeout(30_000);

type Screen = Awaited<ReturnType<typeof openMyPay>>;

/** «Evaluación · sáb 12 dic», of one Client, collected that day unless it is still a draft. */
const evaluation = (client: string, day: number, { cents = 5_000, paid = true } = {}) => ({
  id: `statement-${client}`,
  staffMemberId: "staff-gabriela",
  staffMemberName: "Gabriela Rojas",
  month: "2026-12-01",
  evaluationId: `evaluation-${client}`,
  periodLabel: `Evaluación · ${client}`,
  periodStart: `2026-12-${String(day).padStart(2, "0")}`,
  periodEnd: `2026-12-${String(day + 1).padStart(2, "0")}`,
  state: paid ? "approved" : "draft",
  totalCentavos: cents,
  salaryPaymentId: paid ? `payment-${client}` : null,
  lines: [{ kind: "evaluation", detail: `x · ${client}`, amountCentavos: cents }],
});

const december = (andreaCents = 5_000) => [
  evaluation("Valeria Quiroga", 16, { paid: false }),
  evaluation("Sofía Guzmán", 15),
  evaluation("Andrea Rocha", 12, { cents: andreaCents }),
  evaluation("Carolina Vega", 10),
  evaluation("Rocío Vargas", 9),
  evaluation("Carla Mendoza", 7),
];

const openPay = (statements = december()) =>
  openMyPay(
    {
      statements: () => jsonResponse(statements),
      payments: () =>
        jsonResponse(
          statements
            .filter(({ salaryPaymentId }) => salaryPaymentId !== null)
            .map(({ periodStart, salaryPaymentId, totalCentavos }) => ({
              id: salaryPaymentId,
              amountCentavos: totalCentavos,
              paidOn: periodStart,
              receiptUrl: null,
            })),
        ),
      extra: {
        "/api/v1/staff-members/current/earnings?month=2026-12": () =>
          jsonResponse(gabrielaDecember),
        "/api/v1/staff-members/current/earnings/months": () => jsonResponse(gabrielaMonths),
      },
    },
    { ...trainerProfile, role: "nutritionist" },
  );

const openWeek = async (screen: Screen, name: RegExp) => {
  await fireEvent.press(await screen.findByRole("button", { name }));
  return within(await screen.findByTestId("paid-evaluations"));
};

const rowNames = (list: ReturnType<typeof within>) =>
  list.getAllByTestId("pay-history-row").map((row) => row.props.accessibilityLabel as string);

// Audit 2-193 (answer R19): boards EP-semana, EP-mes and their rows.
describe("a Nutritionist's paid Evaluations", () => {
  pinPayDay("2026-12-17");
  afterEach(async () => {
    jest.restoreAllMocks();
    await cleanup();
    clearMobileQueryCache();
  });

  it("opens an earlier week from «Historial», and each payment from it", async () => {
    const screen = await openPay();
    const list = await openWeek(screen, /^7–12 dic, 4 evaluaciones/);

    expect(screen.getByRole("header", { name: "7–12 dic" })).toBeOnTheScreen();
    expect(screen.getByText("Evaluaciones pagadas")).toBeOnTheScreen();
    const card = within(screen.getByTestId("paid-evaluations-total"));
    expect(card.getByText("Total pagado")).toBeOnTheScreen();
    expect(card.getByText("Bs 200")).toBeOnTheScreen();
    expect(card.getByText("4 evaluaciones × Bs 50")).toBeOnTheScreen();
    expect(rowNames(list)).toEqual([
      "Evaluación · sáb 12 dic, Andrea Rocha · pagado el sáb 12 dic, Bs 50",
      "Evaluación · jue 10 dic, Carolina Vega · pagado el jue 10 dic, Bs 50",
      "Evaluación · mié 9 dic, Rocío Vargas · pagado el mié 9 dic, Bs 50",
      "Evaluación · lun 7 dic, Carla Mendoza · pagado el lun 7 dic, Bs 50",
    ]);

    await fireEvent.press(list.getByRole("button", { name: /Carolina Vega/ }));
    expect(await screen.findByTestId("pay-statement")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Volver a Evaluaciones pagadas" }));
    expect(await screen.findByTestId("paid-evaluations")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Volver a Mis pagos" }));
    await waitFor(() => expect(screen.getByText("Historial")).toBeOnTheScreen());
  });

  it("multiplies nothing when the rate changed within the week", async () => {
    const screen = await openPay(december(8_000));
    await openWeek(screen, /^7–12 dic/);

    const card = within(screen.getByTestId("paid-evaluations-total"));
    expect(card.getByText("Bs 230")).toBeOnTheScreen();
    expect(card.getByText("4 evaluaciones")).toBeOnTheScreen();
  });

  it("opens the month's from «Pagadas», and back to «Lo que ganaste»", async () => {
    const screen = await openPay();
    await fireEvent.press(await screen.findByText("Lo que ganaste por mes"));
    const list = await openWeek(screen, /^Pagadas,/);

    expect(screen.getByRole("header", { name: "Diciembre 2026" })).toBeOnTheScreen();
    expect(rowNames(list)).toHaveLength(5);
    expect(list.queryByText(/Valeria Quiroga/)).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Volver a Lo que ganaste" }));
    expect(await screen.findByTestId("month-earnings")).toBeOnTheScreen();
    // «Por cobrar» only says how much.
    expect(screen.queryByRole("button", { name: /^Por cobrar,/ })).toBeNull();
  });

  it("stands in one 560 column on a tablet (EP-semana-T)", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const screen = await openPay();
    await openWeek(screen, /^7–12 dic/);

    expect(
      StyleSheet.flatten(screen.getByTestId("paid-evaluations").props.contentContainerStyle),
    ).toMatchObject({ alignSelf: "center", maxWidth: 560 });
    expect(screen.queryByTestId("list-detail")).toBeNull();
  });
});
