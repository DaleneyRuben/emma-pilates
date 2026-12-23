import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { approvedOctober, draftNovember, openStatement, pinPayDay } from "./staff-pay-test-support";

jest.setTimeout(20_000);

const november = {
  ...draftNovember,
  periodEnd: "2026-11-18",
  approvableOn: "2026-11-18",
  totalCentavos: 26_490,
  lines: [
    {
      kind: "class",
      detail: "mar 3 nov · 08:00 · Achumani · Mat Pilates · 1 clienta",
      amountCentavos: 6_500,
    },
    {
      kind: "minimum_not_met",
      detail: "lun 2 nov · 08:00 · Achumani · Mat Pilates",
      amountCentavos: 2_500,
    },
    {
      kind: "minimum_not_met",
      detail: "lun 2 nov · 18:00 · Norte · Reformer",
      amountCentavos: 2_500,
    },
    {
      kind: "minimum_not_met",
      detail: "mié 4 nov · 07:00 · Norte · Reformer",
      amountCentavos: 2_500,
    },
    {
      kind: "commission",
      detail: "Ana Rojas · Plan 30 días · 10 % de Bs 450",
      amountCentavos: 4_500,
    },
    {
      kind: "commission",
      detail: "Sara Paz · Plan 60 días · 10 % de Bs 799",
      amountCentavos: 7_990,
    },
  ],
};

const paidOctober = () =>
  jsonResponse([
    { id: "payment-october", amountCentavos: 32_200, paidOn: "2026-11-01", receiptUrl: null },
  ]);

// E2 B: the total in a Palo de rosa block with its state, then one Crema row
// per concept; a row opens that concept by day (board E2C).
describe("Staff statement by concept", () => {
  // Its period ends on 18 Nov: on the 10th it still runs.
  pinPayDay("2026-11-10");
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("puts the total and its state in the block and one row per concept under the bar", async () => {
    const screen = await openStatement("Pago del 1 al 17 nov", {
      statements: () => jsonResponse([november]),
      payments: () => jsonResponse([]),
    });

    const detail = within(screen.getByTestId("pay-statement"));
    const total = within(detail.getByTestId("pay-statement-total"));
    expect(total.getByText("Total")).toBeOnTheScreen();
    expect(total.getByText("Bs 264,90")).toHaveStyle({ fontSize: 38 });
    expect(
      total.getByText("Período en curso · administración lo revisa desde el mié 18 nov"),
    ).toBeOnTheScreen();
    // Decision 1.4 (E-M06a): the state line replaces the strip card.
    expect(detail.queryByText("Todavía sin aprobar")).toBeNull();
    expect(detail.getByTestId("pay-proportions")).toBeOnTheScreen();

    const classes = within(detail.getByRole("button", { name: /^Clases dictadas,/ }));
    expect(classes.getByText("1 × Bs 65")).toBeOnTheScreen();
    expect(classes.getByText("Bs 65")).toBeOnTheScreen();
    const cancelled = within(
      detail.getByRole("button", { name: /^Clases canceladas por pocas reservas,/ }),
    );
    expect(cancelled.getByText("3 × Bs 25")).toBeOnTheScreen();
    expect(cancelled.getByText("Bs 75")).toBeOnTheScreen();
    const commissions = within(detail.getByRole("button", { name: /^Comisiones de primer plan,/ }));
    expect(commissions.getByText("2 clientas nuevas")).toBeOnTheScreen();
    expect(commissions.getByText("Bs 124,90")).toBeOnTheScreen();
    // E-M06: no hint under the groups.
    expect(detail.queryByText(/^Toca un grupo/)).toBeNull();
  });

  it("opens a concept by day with each day's count and sum, and each class", async () => {
    const screen = await openStatement("Pago del 1 al 17 nov", {
      statements: () => jsonResponse([november]),
      payments: () => jsonResponse([]),
    });

    await fireEvent.press(
      screen.getByRole("button", { name: /^Clases canceladas por pocas reservas,/ }),
    );

    const group = within(await waitFor(() => screen.getByTestId("pay-group")));
    expect(
      group.getByRole("header", { name: "Clases canceladas por pocas reservas" }),
    ).toBeOnTheScreen();
    expect(group.getByText("3 clases · Bs 75")).toBeOnTheScreen();
    expect(group.getByText("lunes 2 nov")).toBeOnTheScreen();
    expect(group.getByText("2 · Bs 50")).toBeOnTheScreen();
    expect(group.getByText("miércoles 4 nov")).toBeOnTheScreen();
    // E-M07 (344u): one line between a day's classes and the next day.
    const [firstDay, nextDay] = group.getAllByTestId("pay-day-strip");
    expect(firstDay).toHaveStyle({ borderBottomWidth: 0, borderTopWidth: 1 });
    expect(nextDay).toHaveStyle({ borderBottomWidth: 0, borderTopWidth: 0 });
    expect(group.getByText("1 · Bs 25")).toBeOnTheScreen();
    expect(group.getAllByText("08:00")).toHaveLength(1);
    expect(group.getByText("18:00")).toBeOnTheScreen();
    expect(group.getAllByText("Reformer")).toHaveLength(2);
    expect(group.getAllByText("Norte")).toHaveLength(2);
    expect(group.getByText("Achumani")).toBeOnTheScreen();
    expect(group.getAllByText("Bs 25")).toHaveLength(3);

    await fireEvent.press(screen.getByRole("button", { name: /^Volver/ }));
    await waitFor(() => expect(screen.getByTestId("pay-statement")).toBeOnTheScreen());
  });

  it("lists commissions by Client and keeps what a taught class says", async () => {
    const screen = await openStatement("Pago del 1 al 17 nov", {
      statements: () => jsonResponse([november]),
      payments: () => jsonResponse([]),
    });

    await fireEvent.press(screen.getByRole("button", { name: /^Comisiones de primer plan,/ }));
    const commissions = within(await waitFor(() => screen.getByTestId("pay-group")));
    // E-M07b: «Comisiones», «De primer plan · Bs 124,90 en total.».
    expect(commissions.getByRole("header", { name: "Comisiones" })).toBeOnTheScreen();
    expect(commissions.getByText("De primer plan · Bs 124,90 en total.")).toBeOnTheScreen();
    expect(commissions.getByText("Ana Rojas")).toBeOnTheScreen();
    expect(commissions.getByText("Plan 30 días · 10 % de Bs 450")).toBeOnTheScreen();
    expect(commissions.getByText("Bs 79,90")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: /^Volver/ }));
    await fireEvent.press(
      await waitFor(() => screen.getByRole("button", { name: /^Clases dictadas,/ })),
    );
    const classes = within(await waitFor(() => screen.getByTestId("pay-group")));
    expect(classes.getByText("martes 3 nov")).toBeOnTheScreen();
    expect(classes.getByText("Achumani · 1 clienta")).toBeOnTheScreen();
  });

  it("says a paid statement is paid and keeps its receipt strip", async () => {
    const screen = await openStatement("Pago de octubre", {
      statements: () => jsonResponse([approvedOctober]),
      payments: paidOctober,
    });

    const detail = within(screen.getByTestId("pay-statement"));
    const total = within(detail.getByTestId("pay-statement-total"));
    expect(total.getByText("Bs 322")).toBeOnTheScreen();
    expect(total.getByText("Revisado")).toBeOnTheScreen();
    expect(detail.getByText("Pagado el dom 1 nov")).toBeOnTheScreen();
  });
});
