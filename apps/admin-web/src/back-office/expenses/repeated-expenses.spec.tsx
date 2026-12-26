import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { formatMonth, monthName } from "../../lib/bolivia-time";
import { centro } from "../../test/booking-handlers";
import {
  endRepeatedPath,
  expensesPath,
  internet,
  rent,
} from "../../test/expense-fixtures";
import { apiUrl, problemResponse, server, useMockServer } from "../../test/msw";
import { renderAdmin } from "../../test/render-admin";
import {
  cleaningRow,
  current,
  internetDue,
  next,
  page,
  previous,
  recording,
  rentDue,
  sent,
  today,
  toPay,
} from "../../test/repeated-expense-fixtures";

// «Se repite cada mes» (owner, 2026-12-23).
describe("Gastos with expenses that repeat every month", () => {
  useMockServer();
  beforeEach(() => {
    sent.length = 0;
  });

  it("lists what the month still has to pay over what it paid", async () => {
    server.use(
      ...page([cleaningRow], () => [rentDue(current), internetDue(current)]),
    );
    renderAdmin("/dinero/gastos");
    const pending = await toPay(current);
    expect(within(pending).getByText("Bs 6.750")).toBeVisible();
    expect(within(pending).getByText("Alquiler")).toBeVisible();
    expect(
      within(pending).getByText(`Bs 6.500 en ${monthName(previous)}`),
    ).toBeVisible();
    expect(
      within(pending).getAllByRole("button", { name: /^Registrar pago/ }),
    ).toHaveLength(2);
    expect(screen.getByRole("heading", { name: "Pagados" })).toBeVisible();
  });

  it("shows only what the chosen category still has to pay", async () => {
    server.use(
      ...page([cleaningRow], () => [rentDue(current), internetDue(current)]),
    );
    renderAdmin(`/dinero/gastos?expenseCategoryId=${internet.id}`);
    const pending = await toPay(current);
    expect(within(pending).queryByText("Alquiler")).toBeNull();
    expect(within(pending).getAllByText(/Bs 250/)).toHaveLength(2);
  });

  it("draws nothing new for a month that owes nothing", async () => {
    server.use(...page([cleaningRow], () => []));
    renderAdmin("/dinero/gastos");
    await screen.findByRole("cell", { name: "Limpieza" });
    expect(screen.queryByText(/Por pagar/)).toBeNull();
    expect(screen.queryByText("Pagados")).toBeNull();
  });

  it("marks the ones that repeat", async () => {
    server.use(
      ...page(
        [
          {
            ...cleaningRow,
            repeatsMonthly: true,
            recurringMonth: `${current}-01`,
          },
        ],
        () => [],
      ),
    );
    renderAdmin("/dinero/gastos");
    expect(await screen.findByText("Cada mes")).toBeVisible();
  });

  it("records the payment of the month with the amount already there", async () => {
    let pending = [rentDue(current)];
    server.use(...page([cleaningRow], () => pending), recording());
    const { user } = renderAdmin("/dinero/gastos");
    await user.click(
      within(await toPay(current)).getByRole("button", {
        name: "Registrar pago de Alquiler",
      }),
    );
    const panel = await screen.findByRole("dialog", { name: "Registrar pago" });
    expect(
      within(panel).getByText(
        `Alquiler de ${monthName(current)} · Sucursal Centro`,
      ),
    ).toBeVisible();
    expect(within(panel).getByLabelText("Monto")).toHaveValue("6.500,00");
    const was = `En ${monthName(previous)} fueron Bs 6.500.`;
    expect(within(panel).getByText(was)).toBeVisible();

    await user.clear(within(panel).getByLabelText("Monto"));
    await user.type(within(panel).getByLabelText("Monto"), "6800");
    expect(
      within(panel).getByText(
        `${was} Desde ${monthName(next)} contamos Bs 6.800.`,
      ),
    ).toBeVisible();
    pending = [];
    await user.click(within(panel).getByRole("button", { name: "Guardar" }));

    expect(
      await screen.findByText(
        "Gasto de Bs 6.800 en Alquiler registrado en Centro.",
      ),
    ).toBeInTheDocument();
    expect(sent).toEqual([
      {
        branchId: centro.id,
        expenseCategoryId: rent.id,
        amountCentavos: 680_000,
        incurredOn: today,
        detail: "Local de Centro",
        pays: {
          recurringExpenseId: rentDue(current).recurringExpenseId,
          month: current,
        },
      },
    ]);
    await waitFor(() => expect(screen.queryByText(/Por pagar/)).toBeNull());
  });

  it("goes one month ahead, shows only what to pay, and stays there", async () => {
    server.use(
      ...page([], () => [rentDue(next)]),
      recording({ repeatsMonthly: true, recurringMonth: `${next}-01` }),
    );
    const { user, router } = renderAdmin("/dinero/gastos");
    await user.click(
      await screen.findByRole("button", { name: "Mes siguiente" }),
    );
    const pending = await toPay(next);
    expect(
      screen.getByRole("button", { name: "Mes siguiente" }),
    ).toBeDisabled();
    await waitFor(() =>
      expect(screen.queryByText(/No hay gastos en/)).toBeNull(),
    );
    expect(
      screen.queryByRole("region", { name: `Total de ${formatMonth(next)}` }),
    ).toBeNull();

    await user.click(within(pending).getByRole("button"));
    const panel = await screen.findByRole("dialog", { name: "Registrar pago" });
    expect(
      within(panel).getByText(
        `Cuenta en ${monthName(next)}. En ${monthName(current)} fueron Bs 6.500.`,
      ),
    ).toBeVisible();
    await user.click(within(panel).getByRole("button", { name: "Guardar" }));
    await screen.findByText(/registrado en Centro/);
    expect(sent).toMatchObject([{ incurredOn: today, pays: { month: next } }]);
    expect(router.state.matches.at(-1)?.search).toMatchObject({ month: next });
  });

  it("stops one from the month it was to pay, asking first", async () => {
    const ended: unknown[] = [];
    server.use(
      ...page([cleaningRow], () => [rentDue(current)]),
      http.post(apiUrl(endRepeatedPath), async ({ request, params }) => {
        ended.push([params.recurringExpenseId, await request.json()]);
        return new Response(null, { status: 204 });
      }),
    );
    const { user } = renderAdmin("/dinero/gastos");
    await user.click(within(await toPay(current)).getByRole("button"));
    await user.click(
      await screen.findByRole("button", { name: "Ya no se repite" }),
    );
    const dialog = await screen.findByRole("alertdialog", {
      name: "¿El alquiler ya no se repite?",
    });
    expect(
      within(dialog).getByText(
        `Deja de contar desde ${monthName(current)}. Lo que ya pagaste queda igual.`,
      ),
    ).toBeVisible();
    await user.click(
      within(dialog).getByRole("button", { name: "Sí, ya no se repite" }),
    );
    await waitFor(() =>
      expect(ended).toEqual([
        [rentDue(current).recurringExpenseId, { month: current }],
      ]),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Registrar pago" }),
      ).toBeNull(),
    );
  });

  it("says when someone else paid that month first", async () => {
    let pending = [rentDue(current)];
    server.use(
      ...page([cleaningRow], () => pending),
      http.post(apiUrl(expensesPath), () => {
        pending = [];
        return problemResponse(409, "recurring_expense_not_pending");
      }),
    );
    const { user } = renderAdmin("/dinero/gastos");
    await user.click(within(await toPay(current)).getByRole("button"));
    await user.click(await screen.findByRole("button", { name: "Guardar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Este pago ya no está por pagar.",
    );
    // «Cierra el panel para ver la lista actual»: it is.
    await waitFor(() => expect(screen.queryByText(/^Por pagar/)).toBeNull());
  });
});
