import { screen, within } from "@testing-library/react";
import { http } from "msw";
import { apiUrl, jsonResponse, server, useMockServer } from "../../../test/msw";
import { payrollStaffHandler } from "../../../test/payroll-fixtures";
import { renderAdmin } from "../../../test/render-admin";
import { salaryReceiptHandlers } from "../../../test/salary-receipt-upload";
import { signedInHandlers } from "../../../test/session-handlers";
import { december } from "../../../test/staff-pay-december-fixtures";
import { staffPayPath } from "../../../test/staff-pay-fixtures";

const rowsOf = (name: string) =>
  screen.getAllByRole("row", { name: new RegExp(`^${name}`) });

// AFT-027 (follow-ups 339, 339a and 339b, RW-sueldos-por-periodo): Sueldos
// lists one row per period or Evaluation, each named by its period.
describe("Sueldos by each person's period", () => {
  useMockServer();
  beforeEach(() => {
    server.use(
      ...signedInHandlers(),
      payrollStaffHandler(),
      ...salaryReceiptHandlers(),
      http.get(apiUrl(staffPayPath), () => jsonResponse(december())),
    );
  });

  it("totals the cards by people and names each row's period", async () => {
    renderAdmin("/dinero/sueldos?month=2026-12");

    expect(
      await screen.findByText(
        "Todo el personal en un solo lugar: lo que se le debe a cada una según su período y lo que ya pagaste.",
      ),
    ).toBeInTheDocument();
    const toPay = await screen.findByRole("region", { name: "Por pagar" });
    expect(within(toPay).getByText("Bs 880")).toBeInTheDocument();
    expect(within(toPay).getByText("3 personas")).toBeInTheDocument();
    const paid = screen.getByRole("region", { name: "Ya pagado" });
    expect(
      within(paid).getByText("3 personas · períodos de diciembre"),
    ).toBeInTheDocument();
    const later = screen.getByRole("region", {
      name: "Se paga más adelante",
    });
    expect(
      within(later).getByText(/^Andrea espera 1 asistencia/),
    ).toBeInTheDocument();

    const [daniela] = rowsOf("Daniela Ortiz");
    expect(
      within(daniela!).getByText("Instructora · Semana 7–13 dic"),
    ).toBeInTheDocument();
    expect(within(daniela!).getByText("Bs 650")).toBeInTheDocument();
    expect(within(daniela!).getByText("10 clases")).toBeInTheDocument();
    expect(within(daniela!).getByText("Por pagar")).toBeInTheDocument();

    const [monica] = rowsOf("Mónica Vargas");
    expect(
      within(monica!).getByText("Instructora · Miércoles 16 dic"),
    ).toBeInTheDocument();

    const gabriela = rowsOf("Gabriela Rojas");
    expect(
      within(gabriela[0]!).getByText(
        "Evaluación de Valeria Quiroga, mié 16 dic",
      ),
    ).toBeInTheDocument();
    expect(
      within(gabriela[1]!).getByText("Evaluación de Mariana Peña, mié 16 dic"),
    ).toBeInTheDocument();
    expect(within(gabriela[1]!).getByText("Nutricionista")).toBeInTheDocument();
    expect(within(gabriela[1]!).getByText("Bs 50")).toBeInTheDocument();

    const paula = screen.getByRole("row", { name: /^Paula Rivas/ });
    expect(
      within(paula).getByText("Coordinadora · Diciembre"),
    ).toBeInTheDocument();
    expect(
      within(paula).getByText(
        "Base Bs 3.500 y 5 clientas nuevas; el bono se calcula el 8 ene",
      ),
    ).toBeInTheDocument();
    expect(
      within(paula).getByText("Se paga desde el 8 ene"),
    ).toBeInTheDocument();
  });

  it("holds a closed quincena while one Attendance is missing", async () => {
    renderAdmin("/dinero/sueldos?month=2026-12");

    const andrea = await screen.findByRole("row", { name: /^Andrea Suárez/ });
    expect(
      within(andrea).getByText("Instructora · 1–15 dic"),
    ).toBeInTheDocument();
    expect(within(andrea).getByText("19 clases")).toBeInTheDocument();
    expect(within(andrea).getByText("Falta 1 asistencia")).toBeInTheDocument();
    expect(
      within(andrea).getByRole("button", { name: /^Pagar a Andrea Suárez/ }),
    ).toBeDisabled();
  });

  it("pays one Evaluation of the Nutritionist on its own", async () => {
    const { user } = renderAdmin("/dinero/sueldos?month=2026-12");
    await user.click(
      await screen.findByRole("button", {
        name: "Pagar a Gabriela Rojas · Evaluación · Mariana Peña",
      }),
    );
    const panel = await screen.findByRole("dialog", {
      name: "Pagar a Gabriela Rojas",
    });

    expect(
      within(panel).getByText("Nutricionista · evaluación del mié 16 dic"),
    ).toBeInTheDocument();
    const owed = within(panel).getByRole("region", {
      name: "Lo que se le debe",
    });
    expect(within(owed).getByText("Bs 50")).toBeInTheDocument();
    expect(within(owed).getByText("1 evaluación × Bs 50")).toBeInTheDocument();
    expect(
      within(owed).getByText("Mariana Peña · sin marcar"),
    ).toBeInTheDocument();
    expect(within(owed).getByText("mié 16 dic")).toBeInTheDocument();
    expect(
      within(owed).queryByRole("button", { name: /^Ver las/ }),
    ).not.toBeInTheDocument();
    expect(
      within(panel).getByText(
        "Calculado: 1 evaluación × Bs 50. Se paga con «Asistió», «Faltó» o sin marcar. Puedes cambiarlo.",
      ),
    ).toBeInTheDocument();
    expect(
      within(panel).getByRole("button", { name: "Pagar Bs 50" }),
    ).toBeInTheDocument();
    expect(
      within(panel).getByText("Gabriela recibe un aviso y lo ve en Mis pagos."),
    ).toBeInTheDocument();
  });
});
