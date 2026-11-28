import { cleanup, fireEvent, render, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../../test-support";
import {
  allRows,
  camila,
  homeRoutes,
  lucia,
  paula,
  staffPay,
  staffPayPath,
} from "./salaries-test-support";

jest.setTimeout(20_000);

async function openSalaries(rows: typeof allRows) {
  const fetcher = routeFetcher(homeRoutes({ [staffPayPath]: () => jsonResponse(staffPay(rows)) }));
  const screen = await render(<App runtime={createStaffRuntime(fetcher, "administrator")} />);
  await fireEvent.press(
    await screen.findByTestId("administrator-home-salaries", {}, { timeout: 10_000 }),
  );
  await screen.findByRole("header", { name: "Sueldos" });
  return screen;
}

// E-D31 (owner, 2026-11-28): what each staff member is owed this month and
// what was paid, for the Administrator only.
describe("Sueldos del personal", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("leads with what is left to pay and lists each person by standing (E-D31)", async () => {
    const screen = await openSalaries(allRows);

    expect(await screen.findByLabelText("Por pagar · 4 · Bs 5.720 en total")).toBeOnTheScreen();
    const sofia = within(screen.getByTestId("salary-row-statement-sofia"));
    expect(sofia.getByText("SM")).toBeOnTheScreen();
    expect(sofia.getByText("Sofía Mercado")).toBeOnTheScreen();
    expect(sofia.getByText("Nutricionista")).toBeOnTheScreen();
    expect(sofia.getByText("Bs 450")).toBeOnTheScreen();
    expect(
      within(screen.getByTestId("salary-row-statement-camila")).getByText("QR con problema"),
    ).toBeOnTheScreen();
    expect(screen.getByText("Más adelante")).toBeOnTheScreen();
    expect(
      within(screen.getByTestId("salary-row-statement-paula")).getByText("Desde el 8 dic"),
    ).toBeOnTheScreen();
    expect(screen.getByText("Pagado")).toBeOnTheScreen();
    const paid = within(screen.getByTestId("salary-row-statement-lucia"));
    expect(paid.getByText("Pagado el 25 nov")).toBeOnTheScreen();
    expect(paid.getByText("Bs 975")).toBeOnTheScreen();
  });

  it("opens only the people who can be paid now", async () => {
    const screen = await openSalaries(allRows);

    expect(
      await screen.findByRole("button", { name: "Pagar a Sofía Mercado, Bs 450" }),
    ).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: /Paula Vargas/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Lucía Rojas/ })).toBeNull();
  });

  it("says nobody is left to pay without the block", async () => {
    const screen = await openSalaries([paula, lucia]);

    const card = await screen.findByTestId("salaries-all-clear");
    expect(within(card).getByText("Todo al día")).toBeOnTheScreen();
    expect(within(card).getByText("No hay sueldos por pagar")).toBeOnTheScreen();
    expect(screen.queryByLabelText(/^Por pagar ·/)).toBeNull();
  });

  it("keeps a problem with the QR on the row of someone to pay", async () => {
    const screen = await openSalaries([camila]);

    expect(
      await screen.findByRole("button", {
        name: "Pagar a Camila Torres, Bs 1.040, QR con problema",
      }),
    ).toBeOnTheScreen();
  });
});
