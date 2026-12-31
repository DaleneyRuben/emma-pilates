import {
  getListAdminBranchesQueryKey,
  getListStaffMembersQueryKey,
} from "@pilates/api-contracts";
import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { centro, norte } from "../../test/booking-handlers";
import {
  apiUrl,
  jsonResponse,
  problemResponse,
  server,
  useMockServer,
} from "../../test/msw";
import {
  allBranchesHandler,
  emma,
  staffMembersPath,
  staffPage,
  valentina,
} from "../../test/people-fixtures";
import { renderAdmin } from "../../test/render-admin";
import { signedInHandlers } from "../../test/session-handlers";
import { useNarrowViewport } from "../../test/viewport";

const created: unknown[] = [];
const staffHandlers = (respond: () => Response) => [
  http.get(apiUrl(staffMembersPath), () =>
    jsonResponse(staffPage(created.length > 0 ? [emma, valentina] : [emma])),
  ),
  http.post(apiUrl(staffMembersPath), async ({ request }) => {
    created.push(await request.json());
    return respond();
  }),
];

const openCreate = async (role: "dialog" | "region" = "region") => {
  const rendered = renderAdmin("/estudio/personal");
  await screen.findByRole("cell", { name: /Emma Vargas/ });
  await rendered.user.click(
    screen.getByRole("button", { name: "Nuevo miembro" }),
  );
  return {
    ...rendered,
    panel: await screen.findByRole(role, { name: "Nuevo miembro" }),
  };
};

const trainersKey = getListStaffMembersQueryKey({
  role: "trainer",
  branchId: centro.id,
  pageSize: 100,
});

describe("AW24 Nuevo miembro on a desktop browser", () => {
  useMockServer();
  beforeEach(() => {
    created.length = 0;
    server.use(...signedInHandlers(), allBranchesHandler());
  });

  it("validates every field and explains the activation email instead of a password", async () => {
    server.use(...staffHandlers(() => jsonResponse(valentina, 201)));
    const { panel, user } = await openCreate();

    expect(panel).toHaveAttribute("data-presentation", "detail-column");
    expect(
      within(panel).getByText(
        "Le enviaremos un enlace de activación a este correo. Vence en 7 días.",
      ),
    ).toBeInTheDocument();
    expect(within(panel).queryByText(/Contraseña/)).not.toBeInTheDocument();
    const roles = within(panel).getByRole("group", { name: "Rol" });
    expect(
      within(roles)
        .getAllByRole("radio")
        .map((radio) => radio.getAttribute("value")),
    ).toEqual([
      "trainer",
      "assistant",
      "administrator",
      "nutritionist",
      "coordinator",
    ]);
    expect(within(roles).queryByRole("radio", { checked: true })).toBeNull();
    // FIX-081 (finding 118): «Género» decides how the Role reads; nothing is
    // chosen for her, and the Roles read in the feminine until it is.
    const genders = within(panel).getByRole("group", { name: "Género" });
    expect(
      within(genders)
        .getAllByRole("radio")
        .map((radio) => radio.getAttribute("value")),
    ).toEqual(["female", "male"]);
    expect(within(genders).queryByRole("radio", { checked: true })).toBeNull();

    await user.click(within(panel).getByRole("button", { name: "Guardar" }));
    expect(await within(panel).findByText("Escribe el nombre.")).toBeVisible();
    expect(within(panel).getByText("Escribe un correo válido.")).toBeVisible();
    expect(within(panel).getByText("Escribe su celular.")).toBeVisible();
    expect(
      within(panel).getByText(
        "La asistente lo usa para escribirle por WhatsApp.",
      ),
    ).toBeVisible();
    expect(within(panel).getByText("Elige un rol.")).toBeVisible();
    expect(within(panel).getByText("Elige el género.")).toBeVisible();
    // Her phone counts too, though its value keeps a country (W8).
    expect(
      within(panel).getByText("Faltan 5 datos para guardar"),
    ).toBeVisible();

    await user.click(within(genders).getByRole("radio", { name: "Masculino" }));
    await user.click(within(roles).getByRole("radio", { name: "Instructor" }));
    await user.click(within(panel).getByRole("button", { name: "Guardar" }));
    expect(
      await within(panel).findByText("Elige al menos una sucursal."),
    ).toBeVisible();
    expect(created).toEqual([]);
  });

  it("replaces the Branch choice with a read-only row for an Administrator", async () => {
    server.use(...staffHandlers(() => jsonResponse(valentina, 201)));
    const { panel, user } = await openCreate();
    const branches = within(panel).getByRole("group", {
      name: "Sucursales asignadas",
    });
    expect(
      within(branches)
        .getAllByRole("checkbox")
        .map((box) => box.getAttribute("name")),
    ).toHaveLength(3);

    await user.click(
      within(panel).getByRole("radio", { name: "Administradora" }),
    );

    expect(
      within(panel).queryByRole("group", { name: "Sucursales asignadas" }),
    ).not.toBeInTheDocument();
    expect(
      within(panel).getByText("Todas las sucursales (implícito por el rol)"),
    ).toBeVisible();
  });

  it("creates a pending Staff Member, says the invitation went out, and refreshes every staff list", async () => {
    server.use(...staffHandlers(() => jsonResponse(valentina, 201)));
    const { panel, user, queryClient } = await openCreate();
    queryClient.setQueryData(trainersKey, []);
    const branchesKey = getListAdminBranchesQueryKey({
      status: "active",
      pageSize: 100,
    });

    await user.type(
      within(panel).getByLabelText("Nombre"),
      " Valentina Soria ",
    );
    await user.type(
      within(panel).getByLabelText("Correo electrónico"),
      "valentina@emmapilates.bo",
    );
    await user.type(within(panel).getByLabelText("Celular"), "71234567");
    await user.click(within(panel).getByRole("radio", { name: "Femenino" }));
    await user.click(
      within(panel).getByRole("radio", { name: "Nutricionista" }),
    );
    await user.click(within(panel).getByRole("checkbox", { name: "Centro" }));
    await user.click(within(panel).getByRole("checkbox", { name: "Norte" }));
    await user.click(within(panel).getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Nuevo miembro" }),
      ).not.toBeInTheDocument(),
    );
    expect(created).toEqual([
      {
        name: "Valentina Soria",
        email: "valentina@emmapilates.bo",
        phone: "+591 71234567",
        role: "nutritionist",
        gender: "female",
        branchIds: [centro.id, norte.id],
        evaluationPayCentavos: 5_000,
      },
    ]);
    expect(
      await screen.findByText(
        "Invitación enviada a valentina@emmapilates.bo: tiene 7 días para activar su cuenta.",
      ),
    ).toBeVisible();
    expect(
      await screen.findByRole("cell", { name: /Valentina Soria/ }),
    ).toBeVisible();
    expect(queryClient.getQueryState(trainersKey)?.isInvalidated).toBe(true);
    expect(queryClient.getQueryState(branchesKey)?.isInvalidated).toBe(false);
  });

  // FIX-037 (follow-up 236): «Celular» takes a number from any country.
  it("creates an Administrator without Branches with a foreign mobile", async () => {
    server.use(...staffHandlers(() => jsonResponse(valentina, 201)));
    const { panel, user } = await openCreate();

    await user.type(within(panel).getByLabelText("Nombre"), "Sara Paz");
    await user.type(
      within(panel).getByLabelText("Correo electrónico"),
      "sara@emmapilates.bo",
    );
    await user.click(
      within(panel).getByRole("button", { name: "País: Bolivia, +591" }),
    );
    const frequent = await screen.findByRole("group", { name: "Frecuentes" });
    await user.click(
      within(frequent).getByRole("option", { name: "Argentina +54" }),
    );
    await user.type(within(panel).getByLabelText("Celular"), "9 11 2345 6789");
    await user.click(within(panel).getByRole("radio", { name: "Femenino" }));
    await user.click(
      within(panel).getByRole("radio", { name: "Administradora" }),
    );
    await user.click(within(panel).getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(created).toEqual([
        {
          name: "Sara Paz",
          email: "sara@emmapilates.bo",
          phone: "+54 91123456789",
          role: "administrator",
          gender: "female",
          branchIds: [],
        },
      ]),
    );
  });

  // FIX-036/FIX-037: a Bolivian mobile as libphonenumber knows it; a La Paz
  // fixed line is no mobile.
  it.each(["7000004", "80000001", "22123456"])(
    "refuses the phone %s before sending anything",
    async (typed) => {
      server.use(...staffHandlers(() => jsonResponse(valentina, 201)));
      const { panel, user } = await openCreate();

      await user.type(within(panel).getByLabelText("Nombre"), "Camila Rojas");
      await user.type(
        within(panel).getByLabelText("Correo electrónico"),
        "camila@emmapilates.bo",
      );
      await user.type(within(panel).getByLabelText("Celular"), typed);
      await user.click(
        within(panel).getByRole("radio", { name: "Administradora" }),
      );
      await user.click(within(panel).getByRole("button", { name: "Guardar" }));

      expect(
        await within(panel).findByText(
          "Ese número no parece un celular de Bolivia.",
        ),
      ).toBeInTheDocument();
      expect(created).toEqual([]);
    },
  );

  it("marks an email already in use on its field and keeps what was typed", async () => {
    server.use(...staffHandlers(() => problemResponse(409, "email_in_use")));
    const { panel, user } = await openCreate();

    await user.type(within(panel).getByLabelText("Nombre"), "Emma Duplicada");
    await user.type(
      within(panel).getByLabelText("Correo electrónico"),
      "emma@emmapilates.bo",
    );
    await user.type(within(panel).getByLabelText("Celular"), "71234567");
    await user.click(within(panel).getByRole("radio", { name: "Femenino" }));
    await user.click(within(panel).getByRole("radio", { name: "Asistente" }));
    await user.click(within(panel).getByRole("checkbox", { name: "Centro" }));
    await user.click(within(panel).getByRole("button", { name: "Guardar" }));

    expect(
      await within(panel).findByText("Este correo ya pertenece a otra cuenta."),
    ).toBeVisible();
    expect(within(panel).getByLabelText("Correo electrónico")).toHaveValue(
      "emma@emmapilates.bo",
    );
    expect(within(panel).getByLabelText("Nombre")).toHaveValue(
      "Emma Duplicada",
    );
  });

  it("says when the recipient already got an email a moment ago", async () => {
    server.use(...staffHandlers(() => problemResponse(429, "email_throttled")));
    // Her invitation is still pending, so its link works.
    server.use(
      http.get(apiUrl(staffMembersPath), ({ request }) =>
        new URL(request.url).searchParams.get("status") === "pending"
          ? jsonResponse(
              staffPage([
                {
                  ...valentina,
                  email: "sara@emmapilates.bo",
                  status: "pending",
                  activationExpiresAt: "2099-03-05T15:00:00.000Z",
                },
              ]),
            )
          : undefined,
      ),
    );
    const { panel, user } = await openCreate();

    await user.type(within(panel).getByLabelText("Nombre"), "Sara Paz");
    await user.type(
      within(panel).getByLabelText("Correo electrónico"),
      "sara@emmapilates.bo",
    );
    await user.type(within(panel).getByLabelText("Celular"), "71234567");
    await user.click(within(panel).getByRole("radio", { name: "Femenino" }));
    await user.click(
      within(panel).getByRole("radio", { name: "Administradora" }),
    );
    await user.click(within(panel).getByRole("button", { name: "Guardar" }));

    expect(
      await within(panel).findByText(
        "Ya enviamos un correo a esa dirección hace poco. El enlace vigente sigue sirviendo.",
      ),
    ).toBeVisible();
  });
});

describe("AW24 Nuevo miembro on a narrow browser", () => {
  useMockServer();
  useNarrowViewport();
  beforeEach(() => server.use(...signedInHandlers(), allBranchesHandler()));

  it("opens the form as a full-screen sheet", async () => {
    server.use(...staffHandlers(() => jsonResponse(valentina, 201)));
    const { panel } = await openCreate("dialog");

    expect(panel).toHaveAttribute("data-presentation", "full-screen");
    expect(within(panel).getByRole("group", { name: "Rol" })).toBeVisible();
  });
});
