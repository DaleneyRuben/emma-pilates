import { screen, within } from "@testing-library/react";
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
  member,
  paolaMember,
  rita,
  staffMembersPath,
  staffPage,
  valentina,
} from "../../test/people-fixtures";
import { branchesPath } from "../../test/booking-handlers";
import { compactCard } from "../../test/compact-card";
import { renderAdmin } from "../../test/render-admin";
import { signedInHandlers } from "../../test/session-handlers";
import { useNarrowViewport } from "../../test/viewport";
import { expectLoadingArea } from "../../test/loading-area";

const reads: URLSearchParams[] = [];
const staffTable = (respond: (params: URLSearchParams) => Response) =>
  http.get(apiUrl(staffMembersPath), ({ request }) => {
    const params = new URL(request.url).searchParams;
    // The count of the title's line, whatever the filter shows.
    if (params.get("status") === "active") {
      return jsonResponse({ ...staffPage([]), totalItems: 7 });
    }
    reads.push(params);
    return respond(params);
  });

const rowOf = async (name: string) =>
  (await screen.findByRole("cell", { name: new RegExp(name) }))
    .parentElement as HTMLElement;

describe("AW23 Personal on a desktop browser", () => {
  useMockServer();
  beforeEach(() => {
    reads.length = 0;
    server.use(...signedInHandlers(), allBranchesHandler());
  });

  it("says her Role alone when the Branches could not be read", async () => {
    server.use(
      staffTable(() => jsonResponse(staffPage([emma]))),
      http.get(apiUrl(branchesPath), () =>
        problemResponse(400, "unexpected_error"),
      ),
    );
    renderAdmin("/estudio/personal");

    const emmaRow = await rowOf("Emma Vargas");
    expect(within(emmaRow).getByText("Instructora")).toBeInTheDocument();
  });

  it("lists Staff Members with a neutral Role label, their Branches, and activation status", async () => {
    server.use(
      staffTable(() =>
        jsonResponse(staffPage([camila, emma, paolaMember, rita, valentina])),
      ),
    );
    renderAdmin("/estudio/personal");

    expect(
      await screen.findByRole("heading", { level: 1, name: "Personal" }),
    ).toBeVisible();
    expectLoadingArea("Cargando al personal…");

    expect(
      await screen.findByText("Todo el estudio · 7 miembros activos"),
    ).toBeVisible();
    const emmaRow = await rowOf("Emma Vargas");
    expect(
      within(emmaRow).getByText("Instructora · Centro, Equipetrol"),
    ).toBeInTheDocument();
    expect(within(emmaRow).getByText("Activa")).toBeInTheDocument();
    expect(
      within(emmaRow).getByText("emma@emmapilates.bo · 🇧🇴 +591 70822001"),
    ).toBeInTheDocument();

    const paolaRow = await rowOf("Paola Mendoza");
    expect(
      within(paolaRow).getByText("Administradora · Todas"),
    ).toBeInTheDocument();
    expect(
      within(await rowOf("Valentina Soria")).getByText(
        "Pendiente de activación",
      ),
    ).toBeInTheDocument();
    expect(
      within(await rowOf("Rita Salas")).getByText("Desactivada"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Nuevo miembro" })).toBeEnabled();
    expect(screen.getByText("Mostrando 1–5 de 5 miembros")).toBeVisible();
    expect(reads[0]?.has("role")).toBe(false);
  });

  it("filters by one Role at a time and keeps it in the address", async () => {
    server.use(
      staffTable((params) =>
        jsonResponse(
          staffPage(params.get("role") === "assistant" ? [camila] : [emma]),
        ),
      ),
    );
    const { router, user } = renderAdmin("/estudio/personal?page=2");
    await rowOf("Emma Vargas");
    const filter = within(screen.getByRole("group", { name: "Rol" }));
    expect(
      filter.getByRole("button", { name: "Todos los roles" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      filter.getAllByRole("button").map((chip) => chip.textContent),
    ).toEqual([
      "Todos los roles",
      "Instructoras",
      "Asistentes",
      "Nutricionistas",
      "Coordinadoras",
      "Administradoras",
    ]);

    await user.click(filter.getByRole("button", { name: "Asistentes" }));

    expect(await rowOf("Camila Rojas")).toBeVisible();
    expect(reads.at(-1)?.get("role")).toBe("assistant");
    expect(router.state.matches.at(-1)?.search).toEqual({
      page: 1,
      pageSize: 20,
      role: "assistant",
    });
  });

  it("says when no Staff Member has the Role and when the table cannot load", async () => {
    server.use(staffTable(() => jsonResponse(staffPage([]))));
    const { user } = renderAdmin("/estudio/personal?role=nutritionist");
    expect(
      await screen.findByText("No hay miembros con este rol."),
    ).toBeInTheDocument();

    server.use(staffTable(() => problemResponse(500, "unexpected_error")));
    await user.click(screen.getByRole("button", { name: "Todos los roles" }));
    expect(
      await screen.findByText(
        "No pudimos cargar al personal.",
        {},
        { timeout: 5_000 },
      ),
    ).toBeInTheDocument();
  });

  // FIX-081 (finding 118): each Role reads in the member's gender.
  it("names a man's Role in the masculine", async () => {
    const diego = member("07", "Diego Paz", { gender: "male" });
    const mario = member("08", "Mario Rojas", {
      role: "coordinator",
      gender: "male",
      branchIds: [],
    });
    server.use(staffTable(() => jsonResponse(staffPage([diego, mario]))));
    renderAdmin("/estudio/personal");

    expect(
      within(await rowOf("Diego Paz")).getByText(/^Instructor · /),
    ).toBeInTheDocument();
    expect(
      within(await rowOf("Mario Rojas")).getByText("Coordinador · Todas"),
    ).toBeInTheDocument();
  });

  it("hides the create action from an Administrator who lost access", async () => {
    server.use(staffTable(() => problemResponse(403, "staff_access_denied")));
    renderAdmin("/estudio/personal");

    expect(
      await screen.findByText("No tienes permiso para ver esta sección."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Nuevo miembro" }),
    ).not.toBeInTheDocument();
  });
});

describe("AW23 Personal on a narrow browser", () => {
  useMockServer();
  useNarrowViewport();
  beforeEach(() => server.use(...signedInHandlers(), allBranchesHandler()));

  it("shows one labelled card per Staff Member", async () => {
    server.use(staffTable(() => jsonResponse(staffPage([emma]))));
    renderAdmin("/estudio/personal");

    const card = compactCard(
      (await screen.findByText("Instructora · Centro, Equipetrol")).closest(
        "tr",
      )!,
    );
    expect(card).toMatchObject({ compact: true, labels: 0 });
    expect(screen.getByRole("group", { name: "Rol" })).toBeVisible();
  });
});
