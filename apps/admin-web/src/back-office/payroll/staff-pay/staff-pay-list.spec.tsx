import { screen, within } from "@testing-library/react";
import { http } from "msw";
import { apiUrl, jsonResponse, server, useMockServer } from "../../../test/msw";
import {
  allBranchesHandler,
  member,
  staffMembersPath,
  staffPage,
} from "../../../test/people-fixtures";
import { payrollStaffHandler } from "../../../test/payroll-fixtures";
import { renderAdmin } from "../../../test/render-admin";
import { signedInHandlers } from "../../../test/session-handlers";
import {
  november,
  staffPay,
  staffPayPath,
} from "../../../test/staff-pay-fixtures";

const rowOf = (name: string) =>
  screen.findByRole("row", { name: new RegExp(`^${name}`) });

// Owner, 2026-11-28 (RW-sueldos-personal): Sueldos › Personal lists every
// Staff Member of the month, what she is owed and whether she was paid.
describe("Sueldos › Personal", () => {
  useMockServer();
  const asked: string[] = [];
  beforeEach(() => {
    asked.length = 0;
    server.use(...signedInHandlers());
    server.use(
      payrollStaffHandler(),
      http.get(apiUrl(staffPayPath), ({ request }) => {
        asked.push(new URL(request.url).searchParams.get("month") ?? "");
        return jsonResponse(november());
      }),
    );
  });

  it("totals the month and lists each person with what she is owed", async () => {
    renderAdmin("/dinero/sueldos?month=2026-11");

    const toPay = await screen.findByRole("region", { name: "Por pagar" });
    expect(within(toPay).getByText("Bs 5.720")).toBeInTheDocument();
    expect(within(toPay).getByText("4 personas")).toBeInTheDocument();
    const paid = screen.getByRole("region", { name: "Ya pagado" });
    expect(within(paid).getByText("Bs 975")).toBeInTheDocument();
    expect(within(paid).getByText("1 persona")).toBeInTheDocument();
    const later = screen.getByRole("region", {
      name: "Se paga más adelante",
    });
    expect(
      within(later).getByText("Paula · su bono espera las renovaciones"),
    ).toBeInTheDocument();
    expect(asked).toContain("2026-11");

    const daniela = await rowOf("Daniela Ortiz");
    expect(within(daniela).getByText("Instructora")).toBeInTheDocument();
    expect(within(daniela).getByText("Bs 1.430")).toBeInTheDocument();
    expect(within(daniela).getByText("22 clases")).toBeInTheDocument();
    expect(within(daniela).getByText("Por pagar")).toBeInTheDocument();
    expect(within(daniela).getByText("Listo")).toBeInTheDocument();
    expect(
      within(daniela).getByRole("button", { name: "Pagar a Daniela Ortiz" }),
    ).toBeEnabled();

    const sofia = screen.getByRole("row", { name: /^Sofía Mercado/ });
    expect(within(sofia).getByText("Nutricionista")).toBeInTheDocument();
    expect(
      within(sofia).getByText("9 evaluaciones × Bs 50"),
    ).toBeInTheDocument();
    const valeria = screen.getByRole("row", { name: /^Valeria Suárez/ });
    expect(within(valeria).getByText("Asistente")).toBeInTheDocument();
    expect(within(valeria).getByText("Sueldo mensual")).toBeInTheDocument();
    expect(within(valeria).getByText("Sin subir")).toBeInTheDocument();
    const camila = screen.getByRole("row", { name: /^Camila Torres/ });
    expect(within(camila).getByText("Tiene un problema")).toBeInTheDocument();
  });

  it("greys Pagar for who is paid later and offers the receipt of who was paid", async () => {
    const { user } = renderAdmin("/dinero/sueldos?month=2026-11");

    const paula = await rowOf("Paula Vargas");
    expect(within(paula).getByText("Coordinadora")).toBeInTheDocument();
    expect(
      within(paula).getByText("Base Bs 3.500, 6 clientas nuevas y bono"),
    ).toBeInTheDocument();
    expect(
      within(paula).getByText("Se paga desde el 8 dic"),
    ).toBeInTheDocument();
    expect(
      within(paula).getByRole("button", { name: "Pagar a Paula Vargas" }),
    ).toBeDisabled();

    const lucia = screen.getByRole("row", { name: /^Lucía Rojas/ });
    expect(within(lucia).getByText("Pagado el mié 25 nov")).toBeInTheDocument();
    expect(
      within(lucia).queryByRole("button", { name: /^Pagar/ }),
    ).not.toBeInTheDocument();
    await user.click(
      within(lucia).getByRole("button", {
        name: "Ver comprobante de Lucía Rojas",
      }),
    );
    const viewer = await screen.findByRole("dialog", {
      name: "Comprobante ampliado",
    });
    expect(within(viewer).getByRole("img")).toHaveAttribute(
      "src",
      "/api/v1/administrator/salary-payments/pay-lucia/receipt",
    );
  });

  it("says so when nobody has pay in the month", async () => {
    server.use(
      http.get(apiUrl(staffPayPath), () => jsonResponse(staffPay([]))),
    );
    renderAdmin("/dinero/sueldos?month=2026-11");

    expect(
      await screen.findByText(
        "Noviembre de 2026: nadie tiene un sueldo por pagar ni pagado.",
      ),
    ).toBeInTheDocument();
  });

  // V12-5 A (owner, 2026-12-30): her evaluations are owed, and no row says it.
  it.each([
    ["beside other pay", () => november()],
    ["when nobody else has pay", () => staffPay([])],
  ])(
    "names the Nutritionist without an amount and leads to write it, %s",
    async (_, month) => {
      const gabriela = member("08", "Gabriela Rojas", { role: "nutritionist" });
      server.use(
        http.get(apiUrl(staffPayPath), () =>
          jsonResponse({
            ...month(),
            withoutAmount: [
              {
                staffMemberId: gabriela.id,
                staffMemberName: gabriela.name,
                month: null,
              },
            ],
          }),
        ),
        allBranchesHandler(),
        http.get(apiUrl(staffMembersPath), () =>
          jsonResponse(staffPage([gabriela])),
        ),
      );
      const { user } = renderAdmin("/dinero/sueldos?month=2026-11");

      expect(
        await screen.findByText(
          "Gabriela Rojas no tiene pago por evaluación. Escríbelo para calcular lo que se le debe.",
        ),
      ).toBeVisible();
      const link = screen.getByRole("link", { name: /^Escribir el monto/ });
      expect(link).toHaveTextContent("Escribir el monto");
      await user.click(link);

      const panel = await screen.findByRole("region", {
        name: "Editar miembro",
      });
      expect(await within(panel).findByText("Sueldo")).toBeVisible();
      expect(within(panel).getByDisplayValue("Gabriela Rojas")).toBeVisible();
    },
  );

  it("names the month when her amount starts later", async () => {
    server.use(
      http.get(apiUrl(staffPayPath), () =>
        jsonResponse({
          ...november(),
          withoutAmount: [
            {
              staffMemberId: "gabriela",
              staffMemberName: "Gabriela Rojas",
              month: "2026-10",
            },
          ],
        }),
      ),
    );
    renderAdmin("/dinero/sueldos?month=2026-11");

    expect(
      await screen.findByText(
        "Gabriela Rojas no tiene pago por evaluación en octubre. Escríbelo para calcular lo que se le debe.",
      ),
    ).toBeVisible();
  });

  it("says nothing when every Nutritionist has her amount", async () => {
    renderAdmin("/dinero/sueldos?month=2026-11");
    await rowOf("Daniela Ortiz");

    expect(screen.queryByText(/no tiene pago por evaluación/)).toBeNull();
  });
});
