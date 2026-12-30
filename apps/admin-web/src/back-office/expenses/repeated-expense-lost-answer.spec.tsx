import type { PendingExpenseDto } from "@pilates/api-contracts";
import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import {
  expenseRow,
  expensesPath,
  pendingExpensesPath,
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
import {
  cleaningRow,
  current,
  next,
  page,
  rentDue,
  today,
} from "../../test/repeated-expense-fixtures";

type Sent = { key: string | null; body: Record<string, unknown> };

// ADR-0060: a save whose answer never came may be recorded already. The next
// «Guardar» is that same request, with its key, so it counts once.
describe("«Guardar» again after an answer about a repeated expense was lost", () => {
  useMockServer();

  /** As the server: one Expense per key, and what was paid is no longer to pay. */
  const openForm = async (
    first: "answer lost" | "refused",
    toPay: PendingExpenseDto[] = [rentDue(current)],
  ) => {
    const sent: Sent[] = [];
    const recorded = new Map<string | null, Record<string, unknown>>();
    server.use(
      ...page([cleaningRow], () => []),
      http.get(apiUrl(pendingExpensesPath), () =>
        jsonResponse({
          items: [...recorded.values()].some((body) => "pays" in body)
            ? []
            : toPay,
        }),
      ),
      http.post(apiUrl(expensesPath), async ({ request }) => {
        const key = request.headers.get("idempotency-key");
        const body = (await request.json()) as Record<string, unknown>;
        sent.push({ key, body });
        if (sent.length === 1 && first === "refused") {
          return problemResponse(422, "expense_date_invalid");
        }
        recorded.set(key, body);
        return sent.length === 1
          ? HttpResponse.error()
          : jsonResponse(expenseRow("09", rent, 650_000, today), 201);
      }),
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
    const save = () =>
      user.click(within(panel).getByRole("button", { name: "Guardar" }));
    const answer = async (name: string) =>
      user.click(await screen.findByRole("button", { name }));
    return { answer, panel, recorded, save, sent, user };
  };

  it("repeats «Sí, es ese» and records one expense", async () => {
    const { answer, panel, recorded, save, sent } =
      await openForm("answer lost");
    await save();
    await answer("Sí, es ese");
    await within(panel).findByText(/No pudimos guardar/);

    await save();
    await screen.findByText(/registrado en Centro/);

    expect(sent).toHaveLength(2);
    expect(sent[1]).toEqual(sent[0]);
    expect([...recorded.values()]).toMatchObject([
      { pays: { month: current } },
    ]);
  });

  it("repeats «No, es otro gasto» without asking again", async () => {
    const { answer, panel, recorded, save, sent } =
      await openForm("answer lost");
    await save();
    await answer("No, es otro gasto");
    await within(panel).findByText(/No pudimos guardar/);

    await save();
    await screen.findByText(/registrado en Centro/);

    expect(sent[1]).toEqual(sent[0]);
    expect(recorded.size).toBe(1);
  });

  it("asks again once the expense is changed, with a key of its own", async () => {
    const { answer, panel, save, sent, user } = await openForm("answer lost", [
      rentDue(current),
      rentDue(next),
    ]);
    await save();
    await answer("No, es otro gasto");
    await within(panel).findByText(/No pudimos guardar/);

    await user.type(within(panel).getByLabelText("Monto"), "0");
    await save();
    await answer("No, es otro gasto");
    await screen.findByText(/registrado en Centro/);

    expect(sent[1]?.body).toMatchObject({ amountCentavos: 6_500_000 });
    expect(sent[1]?.key).not.toBe(sent[0]?.key);
  });

  it("asks again when the server refused it, for nothing was recorded", async () => {
    const { answer, save, sent } = await openForm("refused");
    await save();
    await answer("Sí, es ese");
    await screen.findByText(/No pudimos guardar/);

    await save();
    await answer("No, es otro gasto");
    await screen.findByText(/registrado en Centro/);

    expect(sent).toHaveLength(2);
    expect(sent[1]?.body).not.toHaveProperty("pays");
  });
});
