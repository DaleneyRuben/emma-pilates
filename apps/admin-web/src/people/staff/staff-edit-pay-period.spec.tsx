import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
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
  payPeriodHandler,
  referralCodeHandler,
  staffMembersPath,
  staffPage,
} from "../../test/people-fixtures";
import { renderAdmin } from "../../test/render-admin";
import { signedInHandlers } from "../../test/session-handlers";

const periodPath = (id: string) => `${staffMembersPath}/${id}/pay-period`;
const saved: unknown[] = [];
const asked: string[] = [];

const openMember = async (name: string) => {
  const rendered = renderAdmin("/estudio/personal");
  await rendered.user.click(await screen.findByRole("button", { name }));
  return {
    ...rendered,
    panel: await screen.findByRole("region", { name: "Editar miembro" }),
  };
};

const weekly = { period: "WEEKLY", change: null } as const;
const general =
  "Diario, semanal (lunes a domingo), quincenal (1–15 y 16–fin de mes) o mensual. Se elige al crear la cuenta y empieza en mensual si no se cambia.";

// AFT-026 (follow-ups 339 and 339a, RW-personal-periodo): the Administrator
// changes a Trainer's period on the web; it applies from her next period
// and the days left before it are paid apart.
describe("AW24 Editar miembro «Período de pago»", () => {
  useMockServer();
  beforeEach(() => {
    saved.length = 0;
    asked.length = 0;
    server.use(
      ...signedInHandlers(),
      allBranchesHandler(),
      referralCodeHandler(),
      http.get(apiUrl(staffMembersPath), () =>
        jsonResponse(staffPage([emma, camila])),
      ),
    );
  });

  it("shows a Trainer's period between her Role and her code", async () => {
    server.use(payPeriodHandler(weekly));
    const { panel } = await openMember("Emma Vargas");

    const section = await within(panel).findByRole("region", {
      name: "Período de pago",
    });
    const chips = within(section).getByRole("group", {
      name: "Cada cuánto cobra",
    });
    expect(
      within(chips)
        .getAllByRole("radio")
        .map((radio) => radio.closest("label")?.textContent),
    ).toEqual(["Diario", "Semanal", "Quincenal", "Mensual"]);
    expect(
      await within(chips).findByRole("radio", { name: "Semanal" }),
    ).toBeChecked();
    expect(within(section).getByText(general)).toBeVisible();
    expect(within(section).queryByText(/^Hoy cobra/)).not.toBeInTheDocument();

    const regions = within(panel)
      .getAllByRole("region")
      .map((region) => region.getAttribute("aria-labelledby"))
      .map((id) => document.getElementById(id ?? "")?.textContent);
    expect(regions).toEqual([
      "Datos",
      "Rol y sucursales",
      "Período de pago",
      "Código de invitación",
    ]);
  });

  it("leaves it out for any other Role", async () => {
    server.use(
      http.get(apiUrl(periodPath(camila.id)), () => {
        asked.push(camila.id);
        return problemResponse(409, "staff_pay_period_not_applicable");
      }),
    );
    const { panel } = await openMember("Camila Rojas");

    expect(
      within(panel).getByRole("region", { name: "Rol y sucursales" }),
    ).toBeVisible();
    expect(
      within(panel).queryByRole("region", { name: "Período de pago" }),
    ).not.toBeInTheDocument();
    expect(asked).toEqual([]);
  });

  it("shows a change still waiting with the days paid apart", async () => {
    server.use(
      payPeriodHandler({
        period: "WEEKLY",
        change: {
          period: "SEMIMONTHLY",
          startsOn: "2027-01-01",
          short: { from: "2026-12-21", until: "2027-01-01" },
        },
      }),
    );
    const { panel } = await openMember("Emma Vargas");
    const section = await within(panel).findByRole("region", {
      name: "Período de pago",
    });

    expect(
      await within(section).findByRole("radio", { name: "Quincenal" }),
    ).toBeChecked();
    expect(
      within(section).getByText(
        "Hoy cobra por semana. Quincenal empieza el vie 1 ene; del lun 21 al jue 31 dic se le paga como un período corto.",
      ),
    ).toBeVisible();
    expect(within(section).getByText(general)).toBeVisible();
  });

  it("says when a new choice starts and saves it with «Guardar cambios»", async () => {
    server.use(
      payPeriodHandler(weekly),
      http.put(apiUrl(periodPath(emma.id)), async ({ request }) => {
        saved.push(await request.json());
        return jsonResponse({
          period: "WEEKLY",
          change: { period: "DAILY", startsOn: "2026-12-21", short: null },
        });
      }),
    );
    const { panel, user } = await openMember("Emma Vargas");
    const section = await within(panel).findByRole("region", {
      name: "Período de pago",
    });
    await user.click(
      await within(section).findByRole("radio", { name: "Diario" }),
    );

    expect(
      within(section).getByText(/^Hoy cobra por semana\. Diario empieza el /),
    ).toBeVisible();
    await user.click(
      within(panel).getByRole("button", { name: "Guardar cambios" }),
    );

    expect(
      await screen.findByText("Guardamos los cambios de Emma Vargas."),
    ).toBeVisible();
    expect(saved).toEqual([{ period: "DAILY" }]);
  });

  it("sends nothing when the period is left as it was", async () => {
    server.use(
      payPeriodHandler(weekly),
      http.put(apiUrl(periodPath(emma.id)), async ({ request }) => {
        saved.push(await request.json());
        return jsonResponse(weekly);
      }),
    );
    const { panel, user } = await openMember("Emma Vargas");
    await within(panel).findByRole("radio", { name: "Semanal", checked: true });
    await user.click(
      within(panel).getByRole("button", { name: "Guardar cambios" }),
    );

    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Editar miembro" }),
      ).not.toBeInTheDocument(),
    );
    expect(saved).toEqual([]);
  });

  it("keeps the panel open with the reason when the change is refused", async () => {
    server.use(
      payPeriodHandler(weekly),
      http.put(apiUrl(periodPath(emma.id)), () =>
        problemResponse(409, "staff_pay_period_not_applicable"),
      ),
    );
    const { panel, user } = await openMember("Emma Vargas");
    await user.click(
      await within(panel).findByRole("radio", { name: "Mensual" }),
    );
    await user.click(
      within(panel).getByRole("button", { name: "Guardar cambios" }),
    );

    expect(
      await within(panel).findByText(
        "Solo una instructora tiene período de pago.",
      ),
    ).toBeVisible();
    expect(
      screen.getByRole("region", { name: "Editar miembro" }),
    ).toBeInTheDocument();
  });
});
