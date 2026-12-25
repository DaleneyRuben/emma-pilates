import type { PendingExpenseDto } from "@pilates/api-contracts";
import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { monthName } from "../../lib/bolivia-time";
import {
  expensesPath,
  pendingExpensesHandler,
  pendingExpensesPath,
  pendingRow,
  rent,
} from "../../test/expense-fixtures";
import {
  apiUrl,
  jsonResponse,
  problemResponse,
  server,
  useMockServer,
} from "../../test/msw";
import { renderAdmin } from "../../test/render-admin";
import { signedOutHandlers } from "../../test/session-handlers";
import {
  cleaningRow,
  current,
  next,
  page,
  recording,
  rentDue,
  sent,
  today,
} from "../../test/repeated-expense-fixtures";

describe("«Nuevo gasto» and «Editar gasto» with expenses that repeat", () => {
  useMockServer();
  beforeEach(() => {
    sent.length = 0;
  });

  const fillNew = async (offers: PendingExpenseDto[]) => {
    server.use(
      ...page([cleaningRow], () => []),
      pendingExpensesHandler(offers),
      recording(),
    );
    const { user } = renderAdmin("/dinero/gastos");
    await screen.findByRole("cell", { name: "Limpieza" });
    await user.click(screen.getByRole("button", { name: "Nuevo gasto" }));
    const panel = await screen.findByRole("dialog", { name: "Nuevo gasto" });
    await user.selectOptions(
      within(panel).getByLabelText("Categoría"),
      rent.id,
    );
    await user.type(within(panel).getByLabelText("Monto"), "6500");
    await user.type(within(panel).getByLabelText("Fecha"), today);
    return { user, panel };
  };
  const save = "Guardar";

  it("marks a new one, and says since when it counts", async () => {
    const { user, panel } = await fillNew([]);
    expect(
      within(panel).getByText(
        "Los sueldos van en Sueldos. El impuesto ya se cuenta solo.",
      ),
    ).toBeVisible();
    const mark = within(panel).getByRole("checkbox", {
      name: "Se repite cada mes",
    });
    expect(mark).not.toBeChecked();
    await user.click(mark);
    expect(
      within(panel).getByText(
        `Desde ${monthName(next)} lo contamos aunque no lo hayas pagado.`,
      ),
    ).toBeVisible();
    await user.click(within(panel).getByRole("button", { name: save }));
    await screen.findByText(/registrado en Centro/);
    expect(sent).toMatchObject([{ repeatsMonthly: true }]);
  });

  // 6-10: the question is asked outside a mutation, so nobody noticed.
  it("goes to Login when the session ended before saving", async () => {
    const { user, panel } = await fillNew([]);
    server.use(
      ...signedOutHandlers(),
      http.get(apiUrl(pendingExpensesPath), () =>
        problemResponse(401, "authentication_required"),
      ),
    );
    await user.click(within(panel).getByRole("button", { name: save }));
    expect(
      await screen.findByText("Tu sesión terminó. Vuelve a iniciar sesión."),
    ).toBeVisible();
  });

  it("asks whether it is the one to pay, and counts it once", async () => {
    const { user, panel } = await fillNew([rentDue(current)]);
    await user.click(within(panel).getByRole("button", { name: save }));
    const dialog = await screen.findByRole("alertdialog", {
      name: `¿Es el alquiler de ${monthName(current)}?`,
    });
    expect(
      within(dialog).getByText(
        "Está por pagar, con Bs 6.500. Si es ese, lo contamos una sola vez.",
      ),
    ).toBeVisible();
    expect(sent).toEqual([]);
    await user.click(
      within(dialog).getByRole("button", { name: "Sí, es ese" }),
    );
    await screen.findByText(/registrado en Centro/);
    expect(sent).toMatchObject([{ pays: { month: current } }]);
  });

  it("records another expense when it is not that one", async () => {
    const { user, panel } = await fillNew([rentDue(current)]);
    await user.click(within(panel).getByRole("button", { name: save }));
    await user.click(
      await screen.findByRole("button", { name: "No, es otro gasto" }),
    );
    await screen.findByText(/registrado en Centro/);
    expect(sent).toHaveLength(1);
    expect(sent[0]).not.toHaveProperty("pays");
  });

  it("records nothing when the question is closed", async () => {
    const { user, panel } = await fillNew([rentDue(current)]);
    await user.click(within(panel).getByRole("button", { name: save }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "Cerrar" }));
    expect(sent).toEqual([]);
    expect(within(panel).getByLabelText("Monto")).toHaveValue("6500");
  });

  it("names two months to pay", async () => {
    const { user, panel } = await fillNew([rentDue(current), rentDue(next)]);
    await user.click(within(panel).getByRole("button", { name: save }));
    const dialog = await screen.findByRole("alertdialog", {
      name: "¿Es uno de estos pagos?",
    });
    expect(
      within(dialog).getByText(
        "Los dos están por pagar. Si es uno, lo contamos una sola vez.",
      ),
    ).toBeVisible();
    expect(
      within(dialog).getByRole("button", {
        name: `Alquiler de ${monthName(current)}`,
      }),
    ).toBeVisible();
    await user.click(
      within(dialog).getByRole("button", {
        name: `Alquiler de ${monthName(next)}`,
      }),
    );
    await screen.findByText(/registrado en Centro/);
    expect(sent).toMatchObject([{ pays: { month: next } }]);
  });

  it("names two expenses of one category by their detail", async () => {
    const { user, panel } = await fillNew([
      rentDue(current, { detail: "Agua" }),
      pendingRow("03", rent, current, { detail: "Internet" }),
    ]);
    await user.click(within(panel).getByRole("button", { name: save }));
    expect(
      await screen.findByRole("button", {
        name: `Agua de ${monthName(current)}`,
      }),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: `Internet de ${monthName(current)}` }),
    ).toBeVisible();
  });

  it("takes the mark off a paid one from the next month", async () => {
    const changes: unknown[] = [];
    const marked = {
      ...cleaningRow,
      repeatsMonthly: true,
      recurringMonth: `${current}-01`,
    };
    server.use(
      ...page([marked], () => []),
      http.put(apiUrl(`${expensesPath}/:expenseId`), async ({ request }) => {
        changes.push(await request.json());
        return jsonResponse({ ...marked, repeatsMonthly: false });
      }),
    );
    const { user } = renderAdmin("/dinero/gastos");
    await user.click(
      await screen.findByRole("button", {
        name: "Editar el gasto de Limpieza",
      }),
    );
    const panel = await screen.findByRole("dialog", { name: "Editar gasto" });
    const mark = within(panel).getByRole("checkbox", {
      name: "Se repite cada mes",
    });
    expect(mark).toBeChecked();
    expect(
      within(panel).getByText(
        `Si la quitas, deja de contar desde ${monthName(next)}.`,
      ),
    ).toBeVisible();
    // Its month may move with its date, so no month is named then.
    const date = within(panel).getByLabelText("Fecha");
    const saved = (date as HTMLInputElement).value;
    await user.clear(date);
    await user.type(date, "2026-01-15");
    expect(
      within(panel).getByText(
        "Si la quitas, deja de contar desde el mes siguiente.",
      ),
    ).toBeVisible();
    await user.clear(date);
    await user.type(date, saved);
    await user.click(mark);
    await user.click(within(panel).getByRole("button", { name: save }));
    await waitFor(() =>
      expect(changes).toMatchObject([{ repeatsMonthly: false }]),
    );
  });
});
