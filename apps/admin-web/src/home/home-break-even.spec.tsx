import type { MonthResultDto } from "@pilates/api-contracts";
import { screen, within } from "@testing-library/react";
import { http } from "msw";
import { boliviaMonth, monthName } from "../lib/bolivia-time";
import { apiUrl, jsonResponse, server, useMockServer } from "../test/msw";
import { renderAdmin } from "../test/render-admin";
import {
  emptyMonthResult,
  monthResultPath,
  seededMonthResult,
} from "../test/report-fixtures";
import {
  coordinatorHandlers,
  signedInHandlers,
} from "../test/session-handlers";

const month = (result: Partial<MonthResultDto>) =>
  http.get(apiUrl(monthResultPath), () =>
    jsonResponse({ ...seededMonthResult("2026-11"), ...result }),
  );

const card = () => screen.findByRole("region", { name: "Punto de equilibrio" });

describe("the break-even on Inicio", () => {
  useMockServer();
  beforeEach(() => server.use(...signedInHandlers()));

  it("says what is missing, what was collected, and the Plans it takes", async () => {
    server.use(
      month({
        cashIncomeCentavos: 1_842_600,
        breakEvenCentavos: 3_627_381,
        breakEvenProgress: {
          missingCentavos: 1_784_781,
          listPlans: 31,
          founderPlans: 36,
        },
      }),
    );
    renderAdmin("/");

    const region = await card();
    expect(await within(region).findByText("Bs 17.847,81")).toBeVisible();
    expect(within(region).getByText("Te faltan")).toBeVisible();
    expect(region).toHaveTextContent(
      `${monthName(boliviaMonth())} · todo el estudio`,
    );
    expect(
      within(region).getByText("Cobraste Bs 18.426 de Bs 36.273,81"),
    ).toBeVisible();
    expect(
      within(region).getByRole("progressbar", {
        name: "Cobraste Bs 18.426 de Bs 36.273,81",
      }),
    ).toHaveAttribute("aria-valuenow", "50");
    expect(
      within(region).getByText(
        "Son unos 31 planes de 8 clases, o 36 al precio de fundadora.",
      ),
    ).toBeVisible();
    expect(
      within(region).getByText(
        "Cuenta lo pagado, lo que falta pagar y el impuesto.",
      ),
    ).toBeVisible();
  });

  it("asks for the month of today", async () => {
    const months: (string | null)[] = [];
    server.use(
      http.get(apiUrl(monthResultPath), ({ request }) => {
        months.push(new URL(request.url).searchParams.get("month"));
        return jsonResponse(seededMonthResult("2026-11"));
      }),
    );
    renderAdmin("/");
    await within(await card()).findByText("Bs 34.172,38");
    expect(months).toEqual([expect.stringMatching(/^\d{4}-\d{2}$/)]);
  });

  it("writes one Plan in the singular", async () => {
    server.use(
      month({
        breakEvenProgress: {
          missingCentavos: 55_000,
          listPlans: 1,
          founderPlans: 2,
        },
      }),
    );
    renderAdmin("/");
    expect(
      await screen.findByText(
        "Es 1 plan de 8 clases, o 2 al precio de fundadora.",
      ),
    ).toBeVisible();
  });

  it("says one number when both prices take the same Plans", async () => {
    server.use(
      month({
        breakEvenProgress: {
          missingCentavos: 100_000,
          listPlans: 2,
          founderPlans: 2,
        },
      }),
    );
    renderAdmin("/");
    expect(
      await screen.findByText("Son unos 2 planes de 8 clases."),
    ).toBeVisible();
  });

  it("leaves the Plans out when none of 8 classes is on sale", async () => {
    server.use(month({ breakEvenProgress: { missingCentavos: 55_000 } }));
    renderAdmin("/");
    const region = await card();
    expect(await within(region).findByText("Bs 550")).toBeVisible();
    expect(within(region).queryByText(/planes? de 8 clases/)).toBeNull();
  });

  it("says the goal was reached, with a full bar and nothing missing", async () => {
    server.use(
      month({
        cashIncomeCentavos: 4_000_000,
        breakEvenCentavos: 3_627_381,
        breakEvenProgress: {
          missingCentavos: 0,
          listPlans: 0,
          founderPlans: 0,
        },
      }),
    );
    renderAdmin("/");
    const region = await card();
    expect(
      await within(region).findByText("Llegaste a la meta del mes"),
    ).toBeVisible();
    expect(
      within(region).getByText("Cobraste Bs 40.000 de Bs 36.273,81"),
    ).toBeVisible();
    expect(within(region).getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "100",
    );
    expect(
      within(region).getByText("Ya cubres todo lo que se paga este mes."),
    ).toBeVisible();
    expect(within(region).queryByText(/faltan|planes/)).toBeNull();
  });

  it("asks for the month's expenses while there is none, with no amount", async () => {
    server.use(month(emptyMonthResult("2026-11")));
    renderAdmin("/");
    const region = await card();
    expect(
      await within(region).findByText(
        "Registra tus gastos del mes y te decimos cuánto falta cobrar.",
      ),
    ).toBeVisible();
    expect(region).not.toHaveTextContent("Bs");
    expect(within(region).queryByRole("progressbar")).toBeNull();
    expect(
      within(region).getByRole("link", { name: "Registrar un gasto" }),
    ).toHaveAttribute("href", "/dinero/gastos");
    expect(
      within(region).queryByRole("button", { name: "Ver cómo se calcula" }),
    ).toBeNull();
  });

  it("opens how it is worked out: paid, to pay, tax and goal", async () => {
    server.use(month({ month: "2026-11-01" }));
    const { user } = renderAdmin("/");
    await user.click(
      await within(await card()).findByRole("button", {
        name: "Ver cómo se calcula",
      }),
    );
    const panel = await screen.findByRole("dialog", {
      name: "Cómo se calcula",
    });
    expect(
      within(panel).getByText("noviembre · todo el estudio"),
    ).toBeVisible();
    const rows = within(panel)
      .getAllByRole("term")
      .map((term) => term.parentElement?.textContent);
    expect(rows).toEqual([
      "Gastos registradosBs 8.500",
      "SueldosBs 0",
      "InternetBs 250",
      "Sueldos de octubre · recepción y coordinaciónBs 12.125",
      "Instructoras · 143 clases de octubreBs 9.295",
      "Nutricionista · 9 consultasBs 450",
      "16 % de lo que cobres hasta la metaBs 5.832,38",
    ]);
    expect(within(panel).getByText("Bs 22.120")).toBeVisible();
    expect(
      within(panel).getByText("Meta de noviembre").parentElement,
    ).toHaveTextContent("Bs 36.452,38");
    expect(
      within(panel).getByText(
        "Cuando registras un pago, el monto real reemplaza al esperado.",
      ),
    ).toBeVisible();
  });

  it.each([true, false])(
    "says that this month's salaries count in the next, only in the opening one (%s)",
    async (payStartsNextMonth) => {
      const { costs } = seededMonthResult("2026-11");
      if (costs === undefined) throw new Error("the fixture has costs");
      server.use(month({ costs: { ...costs, payStartsNextMonth } }));
      const { user } = renderAdmin("/");
      await user.click(
        await within(await card()).findByRole("button", {
          name: "Ver cómo se calcula",
        }),
      );
      const panel = await screen.findByRole("dialog", {
        name: "Cómo se calcula",
      });
      expect(
        within(panel).queryAllByText(
          "Los sueldos de noviembre cuentan en diciembre, cuando se pagan.",
        ),
      ).toHaveLength(payStartsNextMonth ? 1 : 0);
    },
  );

  it("says it is loading, and that it could not load", async () => {
    let answer: (response: Response) => void = () => undefined;
    server.use(
      http.get(
        apiUrl(monthResultPath),
        () =>
          new Promise<Response>((resolve) => {
            answer = resolve;
          }),
      ),
    );
    renderAdmin("/");
    const region = await card();
    expect(
      within(region).getByText("Cargando el punto de equilibrio…"),
    ).toBeVisible();
    answer(new Response(null, { status: 403 }));
    expect(await within(region).findByRole("alert")).toHaveTextContent(
      "No pudimos cargar el punto de equilibrio.",
    );
  });

  it("is not drawn, nor asked for, for the Coordinator", async () => {
    let asked = false;
    server.use(
      ...coordinatorHandlers(),
      http.get(apiUrl(monthResultPath), () => {
        asked = true;
        return new Response(null, { status: 403 });
      }),
    );
    renderAdmin("/");
    await screen.findByRole("region", { name: "Clientas" });
    expect(
      screen.queryByRole("region", { name: "Punto de equilibrio" }),
    ).toBeNull();
    expect(asked).toBe(false);
  });
});
