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

// V12-5 (owner, 2026-12-30): the invitation asks what each Evaluation pays.
describe("AW24 Nuevo miembro «Pago por evaluación»", () => {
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

  it("asks only for a Nutricionista, after her Branches, with Bs 50 written", async () => {
    const { panel, user } = await openCreate();
    const amount = () => within(panel).queryByLabelText("Pago por evaluación");
    expect(amount()).toBeNull();

    await user.click(
      within(panel).getByRole("radio", { name: "Nutricionista" }),
    );
    expect(amount()).toHaveValue("50,00");
    expect(
      within(panel)
        .getByRole("group", { name: "Sucursales asignadas" })
        .compareDocumentPosition(amount()!) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    await user.click(within(panel).getByRole("radio", { name: "Asistente" }));
    expect(amount()).toBeNull();
  });

  it("sends the amount written, and none for another Role", async () => {
    const { panel, user } = await openCreate();
    await fillContact(user, panel);
    await user.click(
      within(panel).getByRole("radio", { name: "Nutricionista" }),
    );
    await user.click(within(panel).getByRole("checkbox", { name: "Centro" }));
    const amount = within(panel).getByLabelText("Pago por evaluación");
    await user.clear(amount);
    await user.click(within(panel).getByRole("button", { name: "Guardar" }));
    expect(
      await within(panel).findByText("Escribe un monto como 50,00."),
    ).toBeVisible();
    expect(created).toEqual([]);

    await user.type(amount, "60");
    await user.click(within(panel).getByRole("button", { name: "Guardar" }));
    await waitFor(() =>
      expect(created).toEqual([
        expect.objectContaining({
          role: "nutritionist",
          branchIds: [centro.id],
          evaluationPayCentavos: 6_000,
        }),
      ]),
    );
  });

  it("never stops another Role over an amount left empty", async () => {
    const { panel, user } = await openCreate();
    await fillContact(user, panel);
    await user.click(
      within(panel).getByRole("radio", { name: "Nutricionista" }),
    );
    await user.click(within(panel).getByRole("checkbox", { name: "Centro" }));
    await user.clear(within(panel).getByLabelText("Pago por evaluación"));
    await user.click(within(panel).getByRole("radio", { name: "Asistente" }));
    await user.click(within(panel).getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(created).toHaveLength(1));
    expect(created[0]).not.toHaveProperty("evaluationPayCentavos");
  });
});
