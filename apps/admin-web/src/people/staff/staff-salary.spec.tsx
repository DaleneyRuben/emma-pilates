import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { addMonths, boliviaMonth } from "../../lib/bolivia-time";
import {
  apiUrl,
  jsonResponse,
  problemResponse,
  server,
  useMockServer,
} from "../../test/msw";
import {
  allBranchesHandler,
  camila,
  emma,
  member,
  payPeriodHandler,
  referralCodeHandler,
  staffMembersPath,
  staffPage,
} from "../../test/people-fixtures";
import { signedInHandlers } from "../../test/session-handlers";
import { openMember } from "../../test/staff-panel-support";

const paula = member("06", "Paula Vargas", {
  role: "coordinator",
  branchIds: [],
});
const sofia = member("07", "Sofía Mercado", { role: "nutritionist" });

const salariesPath = (id: string) => `${staffMembersPath}/${id}/salaries`;

const shortMonths = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];
const short = (month: string) =>
  `${shortMonths[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`;
const longMonths = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];
const long = (month: string) =>
  `${longMonths[Number(month.slice(5, 7)) - 1]} de ${month.slice(0, 4)}`;

const thisMonth = boliviaMonth();
const nextMonth = addMonths(thisMonth, 1);
const lastMonth = addMonths(thisMonth, -1);
const earlier = addMonths(thisMonth, -4);

// Owner, 2026-11-28 (RW-personal-sueldo*): the Administrator sets an
// Assistant's monthly salary, a Coordinator's base and a Nutritionist's pay
// per evaluation from a month on, in «Editar miembro» › Sueldo.
describe("AW24 Editar miembro › Sueldo", () => {
  useMockServer();
  const posted: { path: string; body: unknown }[] = [];
  beforeEach(() => {
    posted.length = 0;
    server.use(
      ...signedInHandlers(),
      allBranchesHandler(),
      referralCodeHandler(),
      payPeriodHandler(),
      http.get(apiUrl(staffMembersPath), () =>
        jsonResponse(staffPage([emma, camila, paula, sofia])),
      ),
    );
    // After the signed-in defaults, which answer «no salary» for everyone.
    server.use(
      http.get(apiUrl(salariesPath(camila.id)), () =>
        jsonResponse({
          kind: "monthly",
          owedSince: null,
          history: [
            {
              amountCentavos: 280_000,
              effectiveFrom: thisMonth,
              effectiveUntil: null,
            },
            {
              amountCentavos: 260_000,
              effectiveFrom: earlier,
              effectiveUntil: thisMonth,
            },
          ],
        }),
      ),
      http.get(apiUrl(salariesPath(paula.id)), () =>
        jsonResponse({
          kind: "monthly",
          owedSince: null,
          history: [
            {
              amountCentavos: 350_000,
              effectiveFrom: earlier,
              effectiveUntil: null,
            },
          ],
        }),
      ),
      http.get(apiUrl(salariesPath(sofia.id)), () =>
        jsonResponse({ kind: "per_evaluation", owedSince: null, history: [] }),
      ),
      ...[camila, paula, sofia].map((one) =>
        http.post(apiUrl(salariesPath(one.id)), async ({ request }) => {
          posted.push({
            path: new URL(request.url).pathname,
            body: await request.json(),
          });
          return jsonResponse({
            kind: "monthly",
            owedSince: null,
            history: [],
          });
        }),
      ),
    );
  });

  it("shows an Assistant's salary, its history and changes it from a month", async () => {
    const { panel, user } = await openMember("Camila Rojas");
    const section = within(panel).getByRole("region", { name: "Sueldo" });

    expect(await within(section).findByText("Sueldo mensual")).toBeVisible();
    expect(within(section).getAllByText("Bs 2.800")[0]).toBeVisible();
    expect(
      within(section).getByText(`Desde ${short(thisMonth)}`),
    ).toBeVisible();
    const history = within(section).getByRole("list", { name: "Historial" });
    expect(
      within(history).getByText(`desde ${short(thisMonth)}`),
    ).toBeVisible();
    expect(within(history).getByText("Bs 2.600")).toBeVisible();
    expect(
      within(history).getByText(
        earlier.slice(0, 4) === lastMonth.slice(0, 4)
          ? `${short(earlier).split(" ")[0]} – ${short(lastMonth)}`
          : `${short(earlier)} – ${short(lastMonth)}`,
      ),
    ).toBeVisible();
    expect(
      within(section).getByText(
        "Con este sueldo calculamos lo que se le debe en Sueldos › Personal. Al pagar, puedes ajustar el monto.",
      ),
    ).toBeVisible();

    const from = within(section).getByLabelText("Desde");
    expect(from).toHaveDisplayValue(long(nextMonth));
    expect(
      within(section).getByText(`${long(thisMonth).split(" ")[0]}: Bs 2.800.`),
    ).toBeVisible();
    await user.type(
      within(section).getByLabelText("Nuevo sueldo mensual"),
      "3.000,00",
    );
    await user.click(
      within(panel).getByRole("button", { name: "Guardar cambios" }),
    );

    await waitFor(() =>
      expect(posted).toEqual([
        {
          path: salariesPath(camila.id),
          body: { amountCentavos: 300_000, effectiveFrom: nextMonth },
        },
      ]),
    );
    expect(
      await screen.findByText("Guardamos los cambios de Camila Rojas."),
    ).toBeInTheDocument();
  });

  it("keeps the Coordinator's base change behind its link", async () => {
    const { panel, user } = await openMember("Paula Vargas");
    const section = within(panel).getByRole("region", { name: "Sueldo" });

    expect(await within(section).findByText("Sueldo base")).toBeVisible();
    expect(
      within(section).getByText(
        "Además de la base, cada mes se suman Bs 50 u 80 por cada clienta nueva y el bono de Bs 400 si se cumple la meta de renovaciones.",
      ),
    ).toBeVisible();
    expect(
      within(section).queryByLabelText("Nuevo sueldo base"),
    ).not.toBeInTheDocument();
    await user.click(
      within(section).getByRole("button", { name: "Cambiar sueldo base" }),
    );
    expect(within(section).getByLabelText("Nuevo sueldo base")).toBeVisible();
    // One amount since the start: no earlier month had another.
    expect(
      within(section).getByText(
        `${long(thisMonth).split(" ")[0]} y los meses anteriores se siguen pagando con Bs 3.500.`,
      ),
    ).toBeVisible();
  });

  it("says a Nutritionist has no pay per evaluation yet and sets one", async () => {
    const { panel, user } = await openMember("Sofía Mercado");
    const section = within(panel).getByRole("region", { name: "Sueldo" });

    expect(
      await within(section).findByText(
        "Todavía no tiene pago por evaluación. Escríbelo para que Sueldos › Personal calcule lo que se le debe.",
      ),
    ).toBeVisible();
    expect(within(section).getByLabelText("Desde")).toHaveDisplayValue(
      long(thisMonth),
    );
    await user.type(
      within(section).getByLabelText("Nuevo pago por evaluación"),
      "50",
    );
    await user.click(
      within(panel).getByRole("button", { name: "Guardar cambios" }),
    );
    await waitFor(() =>
      expect(posted).toEqual([
        {
          path: salariesPath(sofia.id),
          body: { amountCentavos: 5_000, effectiveFrom: thisMonth },
        },
      ]),
    );
  });

  it("starts a Nutritionist's pay in the first month she is owed evaluations (V12-5 A)", async () => {
    server.use(
      http.get(apiUrl(salariesPath(sofia.id)), () =>
        jsonResponse({
          kind: "per_evaluation",
          owedSince: lastMonth,
          history: [],
        }),
      ),
    );
    const { panel, user } = await openMember("Sofía Mercado");
    const section = within(panel).getByRole("region", { name: "Sueldo" });
    const from = await within(section).findByLabelText("Desde");
    expect(from).toHaveDisplayValue(long(lastMonth));
    expect(within(from).getAllByRole("option")).toHaveLength(14);

    await user.type(
      within(section).getByLabelText("Nuevo pago por evaluación"),
      "50",
    );
    await user.click(
      within(panel).getByRole("button", { name: "Guardar cambios" }),
    );
    await waitFor(() =>
      expect(posted).toEqual([
        {
          path: salariesPath(sofia.id),
          body: { amountCentavos: 5_000, effectiveFrom: lastMonth },
        },
      ]),
    );
  });

  it("keeps a raise for next month when an earlier month has no amount", async () => {
    server.use(
      http.get(apiUrl(salariesPath(sofia.id)), () =>
        jsonResponse({
          kind: "per_evaluation",
          owedSince: lastMonth,
          history: [
            {
              amountCentavos: 5_000,
              effectiveFrom: thisMonth,
              effectiveUntil: null,
            },
          ],
        }),
      ),
    );
    const { panel } = await openMember("Sofía Mercado");
    const from = await within(
      within(panel).getByRole("region", { name: "Sueldo" }),
    ).findByLabelText("Desde");

    expect(from).toHaveDisplayValue(long(nextMonth));
    expect(
      within(from).getByRole("option", { name: long(lastMonth) }),
    ).toBeInTheDocument();
  });

  it("says only the month before when an evaluation paid another amount earlier", async () => {
    server.use(
      http.get(apiUrl(salariesPath(sofia.id)), () =>
        jsonResponse({
          kind: "per_evaluation",
          owedSince: null,
          history: [
            {
              amountCentavos: 5_000,
              effectiveFrom: thisMonth,
              effectiveUntil: null,
            },
            {
              amountCentavos: 4_000,
              effectiveFrom: earlier,
              effectiveUntil: thisMonth,
            },
          ],
        }),
      ),
    );
    const { panel } = await openMember("Sofía Mercado");
    const section = within(panel).getByRole("region", { name: "Sueldo" });
    expect(
      await within(section).findByText(
        `${long(thisMonth).split(" ")[0]}: Bs 50 por evaluación.`,
      ),
    ).toBeVisible();
  });

  it("explains a refused month and keeps the panel open", async () => {
    server.use(
      http.post(apiUrl(salariesPath(camila.id)), () =>
        problemResponse(400, "staff_salary_month_past"),
      ),
    );
    const { panel, user } = await openMember("Camila Rojas");
    const section = within(panel).getByRole("region", { name: "Sueldo" });

    await user.type(
      await within(section).findByLabelText("Nuevo sueldo mensual"),
      "3000",
    );
    await user.click(
      within(panel).getByRole("button", { name: "Guardar cambios" }),
    );
    expect(
      await within(section).findByText("Elige este mes o uno posterior."),
    ).toBeVisible();
    expect(
      screen.getByRole("region", { name: "Editar miembro" }),
    ).toBeInTheDocument();
  });

  it("has no Sueldo for a Trainer", async () => {
    const { panel } = await openMember("Emma Vargas");
    await within(panel).findByLabelText("Código personal");
    expect(
      within(panel).queryByRole("region", { name: "Sueldo" }),
    ).not.toBeInTheDocument();
  });
});
