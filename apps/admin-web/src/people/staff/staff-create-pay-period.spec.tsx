import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { centro } from "../../test/booking-handlers";
import { apiUrl, jsonResponse, server, useMockServer } from "../../test/msw";
import {
  allBranchesHandler,
  emma,
  staffMembersPath,
  staffPage,
  valentina,
} from "../../test/people-fixtures";
import { renderAdmin } from "../../test/render-admin";
import { signedInHandlers } from "../../test/session-handlers";

const created: unknown[] = [];

const openCreate = async () => {
  const rendered = renderAdmin("/estudio/personal");
  await screen.findByRole("cell", { name: /Emma Vargas/ });
  await rendered.user.click(
    screen.getByRole("button", { name: "Nuevo miembro" }),
  );
  return {
    ...rendered,
    panel: await screen.findByRole("region", { name: "Nuevo miembro" }),
  };
};

const fillContact = async (
  user: Awaited<ReturnType<typeof openCreate>>["user"],
  panel: HTMLElement,
) => {
  await user.type(within(panel).getByLabelText("Nombre"), "Daniela Ortiz");
  await user.type(
    within(panel).getByLabelText("Correo electrónico"),
    "daniela@example.com",
  );
  await user.type(within(panel).getByLabelText("Celular"), "71234567");
  await user.click(within(panel).getByRole("radio", { name: "Femenino" }));
};

// AFT-026 (follow-up 339a, RW-personal-nuevo-periodo): a new Instructora
// gets her pay period when she is created, Mensual unless it is changed.
describe("AW24 Nuevo miembro «Período de pago»", () => {
  useMockServer();
  beforeEach(() => {
    created.length = 0;
    server.use(
      ...signedInHandlers(),
      allBranchesHandler(),
      http.get(apiUrl(staffMembersPath), () => jsonResponse(staffPage([emma]))),
      http.post(apiUrl(staffMembersPath), async ({ request }) => {
        created.push(await request.json());
        return jsonResponse(valentina, 201);
      }),
    );
  });

  it("shows the four periods only for an Instructora, Mensual chosen, after her Branches", async () => {
    const { panel, user } = await openCreate();

    expect(
      within(panel).queryByRole("group", { name: "Período de pago" }),
    ).not.toBeInTheDocument();
    await user.click(within(panel).getByRole("radio", { name: "Instructora" }));

    const periods = within(panel).getByRole("group", {
      name: "Período de pago",
    });
    expect(
      within(periods)
        .getAllByRole("radio")
        .map((radio) => radio.closest("label")?.textContent),
    ).toEqual(["Diario", "Semanal", "Quincenal", "Mensual"]);
    expect(
      within(periods).getByRole("radio", { name: "Mensual" }),
    ).toBeChecked();
    expect(
      within(panel).getByText(
        "Solo para instructoras. Diario, semanal (lunes a domingo), quincenal (1–15 y 16–fin de mes) o mensual. Puedes cambiarlo después en su perfil.",
      ),
    ).toBeVisible();
    const branches = within(panel).getByRole("group", {
      name: "Sucursales asignadas",
    });
    expect(
      branches.compareDocumentPosition(periods) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    await user.click(within(panel).getByRole("radio", { name: "Asistente" }));
    expect(
      within(panel).queryByRole("group", { name: "Período de pago" }),
    ).not.toBeInTheDocument();
  });

  it("sends the period chosen for an Instructora", async () => {
    const { panel, user } = await openCreate();
    await fillContact(user, panel);
    await user.click(within(panel).getByRole("radio", { name: "Instructora" }));
    await user.click(within(panel).getByRole("checkbox", { name: "Centro" }));
    await user.click(within(panel).getByRole("radio", { name: "Semanal" }));
    await user.click(within(panel).getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(created).toEqual([
        expect.objectContaining({
          role: "trainer",
          branchIds: [centro.id],
          payPeriod: "WEEKLY",
        }),
      ]),
    );
  });

  it("sends Mensual when the period is left as it is", async () => {
    const { panel, user } = await openCreate();
    await fillContact(user, panel);
    await user.click(within(panel).getByRole("radio", { name: "Instructora" }));
    await user.click(within(panel).getByRole("checkbox", { name: "Centro" }));
    await user.click(within(panel).getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(created).toEqual([
        expect.objectContaining({ role: "trainer", payPeriod: "MONTHLY" }),
      ]),
    );
  });

  it("sends no period for any other Role", async () => {
    const { panel, user } = await openCreate();
    await fillContact(user, panel);
    await user.click(within(panel).getByRole("radio", { name: "Instructora" }));
    await user.click(within(panel).getByRole("radio", { name: "Diario" }));
    await user.click(within(panel).getByRole("radio", { name: "Asistente" }));
    await user.click(within(panel).getByRole("checkbox", { name: "Centro" }));
    await user.click(within(panel).getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(created).toHaveLength(1));
    expect(created[0]).toMatchObject({ role: "assistant" });
    expect(created[0]).not.toHaveProperty("payPeriod");
  });
});
