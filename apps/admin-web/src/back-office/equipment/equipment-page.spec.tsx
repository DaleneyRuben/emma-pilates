import { screen, within } from "@testing-library/react";
import { http } from "msw";
import {
  brokenSpring,
  equipmentHandlers,
  equipmentIssuesPath,
  equipmentPath,
  piece,
  reformer5,
} from "../../test/equipment-fixtures";
import {
  apiUrl,
  jsonResponse,
  problemResponse,
  server,
  useMockServer,
} from "../../test/msw";
import { renderAdmin } from "../../test/render-admin";
import {
  coordinatorHandlers,
  signedInHandlers,
} from "../../test/session-handlers";
import { typeDetail } from "../../test/equipment-table";
import { useNarrowViewport } from "../../test/viewport";

const bodies: unknown[] = [];
const recordPost = (path: string, respond: () => Response) =>
  http.post(apiUrl(path), async ({ request }) => {
    const text = await request.text();
    bodies.push(text === "" ? null : JSON.parse(text));
    return respond();
  });

const sectionOf = async (name: RegExp) =>
  (await screen.findByRole("region", { name })) as HTMLElement;
const unitOf = (detail: HTMLElement, name: string) =>
  within(detail).getByText(name).closest("li") as HTMLElement;

// AW37 (BKO-004, FIX-067 option A): one section per equipment type.
describe("AW37 Equipos on a desktop browser", () => {
  useMockServer();
  beforeEach(() => {
    bodies.length = 0;
    server.use(...signedInHandlers());
  });

  it("draws one card per type in API order with its counts", async () => {
    server.use(...equipmentHandlers());
    renderAdmin("/estudio/equipos");

    expect(
      await screen.findByText(
        "Sucursal Centro · 5 tipos de equipo · 3 fallas abiertas",
      ),
    ).toBeVisible();
    const types = await screen.findByRole("region", {
      name: "Equipos de la sucursal",
    });
    expect(within(types).getByText("5 tipos")).toBeVisible();
    expect(
      within(types)
        .getAllByRole("listitem")
        .map((card) =>
          [...card.querySelectorAll("p, [data-status]")].map(
            (part) => part.textContent,
          ),
        ),
    ).toEqual([
      ["Reformer", "Con número · 4 en total · 2 funcionando", "2 con falla"],
      ["Cadillac", "Con número · 1 en total · 1 funcionando"],
      ["Mat", "Con número · 0 en total · 0 funcionando"],
      ["Aros", "Por cantidad · 0 en total · 0 funcionando"],
      ["Balones", "Por cantidad · 12 en total · 11 funcionando", "1 con falla"],
    ]);
    expect(screen.queryByRole("region", { name: /^Reformer ·/ })).toBeNull();
  });

  it("opens a type's units and stock from its row", async () => {
    server.use(...equipmentHandlers());
    const { user } = renderAdmin("/estudio/equipos");

    const reformers = await typeDetail(user, "Reformer");
    expect(reformers).toHaveAccessibleName("Reformer · 4 unidades");
    expect(
      screen.getByRole("button", { name: "Ocultar Reformer" }),
    ).toHaveAttribute("aria-expanded", "true");
    expect(
      within(unitOf(reformers, "Reformer 5")).getByText("Fuera de servicio"),
    ).toBeInTheDocument();
    expect(
      within(unitOf(reformers, "Reformer 2")).getByText("Con falla"),
    ).toBeInTheDocument();
    expect(
      within(unitOf(reformers, "Reformer 1")).queryByText(/Con falla|servicio/),
    ).not.toBeInTheDocument();
    expect(
      within(await typeDetail(user, "Mat")).getByText(
        "Sin unidades en esta sucursal.",
      ),
    ).toBeInTheDocument();

    const balls = await typeDetail(user, "Balones");
    expect(within(balls).getByText("en esta sucursal")).toBeInTheDocument();
    expect(within(balls).getByText("se pueden usar")).toBeInTheDocument();
    expect(within(balls).getByText("dañado")).toBeInTheDocument();
    expect(
      within(balls).queryByRole("button", { name: "Agregar" }),
    ).not.toBeInTheDocument();
    expect(
      within(await typeDetail(user, "Aros")).getByRole("button", {
        name: "Registrar daño",
      }),
    ).toBeDisabled();
    expect(
      screen.queryByRole("button", { name: "Nuevo equipo" }),
    ).not.toBeInTheDocument();
  });

  it("puts the faults above the equipment", async () => {
    server.use(...equipmentHandlers());
    renderAdmin("/estudio/equipos");
    const faults = await sectionOf(/^Fallas abiertas · 3/);
    const table = await screen.findByRole("region", {
      name: "Equipos de la sucursal",
    });
    expect(
      faults.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("lists unit faults and stock damage together in Fallas abiertas", async () => {
    server.use(...equipmentHandlers());
    renderAdmin("/estudio/equipos");
    const faults = await sectionOf(/^Fallas abiertas · 3/);
    expect(
      await within(faults).findByText(brokenSpring.description),
    ).toBeInTheDocument();
    expect(
      within(faults).getByText(/Reportó Emma Vargas · jue 22 oct/),
    ).toBeInTheDocument();
    expect(within(faults).getByText("Reformer 5")).toBeInTheDocument();
    expect(within(faults).getByText("Fuera de servicio")).toBeInTheDocument();
    const damage = within(faults)
      .getByText("Balones · 1 dañado")
      .closest("li") as HTMLElement;
    expect(
      within(damage).getByRole("button", { name: "Dar de baja" }),
    ).toBeInTheDocument();
    expect(
      within(damage).getByRole("button", { name: "Marcar resuelta" }),
    ).toBeInTheDocument();
    expect(
      within(faults).getAllByRole("button", { name: "Dar de baja" }),
    ).toHaveLength(1);
  });

  it("records a fault from a row", async () => {
    server.use(
      ...equipmentHandlers(),
      recordPost(`${equipmentPath}/${piece("reformer", 1).id}/issues`, () =>
        jsonResponse(brokenSpring, 201),
      ),
    );
    const { user } = renderAdmin("/estudio/equipos");
    const reformers = await typeDetail(user, "Reformer");
    await user.click(
      within(unitOf(reformers, "Reformer 1")).getByRole("button", {
        name: "Registrar falla",
      }),
    );
    const panel = await screen.findByRole("region", {
      name: "Registrar falla · Reformer 1",
    });
    await user.type(
      within(panel).getByLabelText("¿Qué pasó?"),
      "La plataforma no frena.",
    );
    await user.click(within(panel).getByLabelText("No se puede usar"));
    await user.click(within(panel).getByRole("button", { name: "Registrar" }));
    expect(
      await screen.findByText("Registramos la falla de Reformer 1."),
    ).toBeVisible();
    expect(bodies).toEqual([
      { description: "La plataforma no frena.", outOfService: true },
    ]);
  });

  it("resolves a fault and retires a unit after asking", async () => {
    server.use(
      ...equipmentHandlers(),
      recordPost(`${equipmentIssuesPath}/${brokenSpring.id}/resolve`, () =>
        jsonResponse({
          ...brokenSpring,
          resolvedAt: "2026-10-23T14:00:00.000Z",
        }),
      ),
      recordPost(`${equipmentPath}/${reformer5.id}/archive`, () =>
        jsonResponse({ ...reformer5, archivedAt: "2026-10-23T14:00:00.000Z" }),
      ),
    );
    const { user } = renderAdmin("/estudio/equipos");
    const faults = await sectionOf(/^Fallas/);
    const spring = (await within(faults).findByText("Reformer 5")).closest(
      "li",
    ) as HTMLElement;
    await user.click(
      within(spring).getByRole("button", { name: "Marcar resuelta" }),
    );
    const confirm = await screen.findByRole("alertdialog", {
      name: "¿Marcar resuelta la falla de Reformer 5?",
    });
    await user.click(
      within(confirm).getByRole("button", { name: "Marcar resuelta" }),
    );
    expect(
      await screen.findByText("Marcamos resuelta la falla de Reformer 5."),
    ).toBeVisible();

    const reformers = await typeDetail(user, "Reformer");
    await user.click(
      within(unitOf(reformers, "Reformer 5")).getByRole("button", {
        name: "Dar de baja",
      }),
    );
    await user.click(
      within(
        await screen.findByRole("alertdialog", {
          name: "¿Dar de baja Reformer 5?",
        }),
      ).getByRole("button", { name: "Dar de baja" }),
    );
    expect(await screen.findByText("Dimos de baja Reformer 5.")).toBeVisible();
    expect(bodies).toEqual([null, null]);
  });

  // The page can be far above the row she acted on.
  it("keeps the question open with the reason when a unit or a fault is refused", async () => {
    server.use(
      ...equipmentHandlers(),
      http.post(apiUrl(`${equipmentPath}/:equipmentId/archive`), () =>
        problemResponse(409, "equipment_archived"),
      ),
      http.post(apiUrl(`${equipmentIssuesPath}/:issueId/resolve`), () =>
        problemResponse(500, "unexpected_error"),
      ),
    );
    const { user } = renderAdmin("/estudio/equipos");
    const reformers = await typeDetail(user, "Reformer");
    await user.click(
      within(unitOf(reformers, "Reformer 5")).getByRole("button", {
        name: "Dar de baja",
      }),
    );
    const retiring = await screen.findByRole("alertdialog");
    await user.click(
      within(retiring).getByRole("button", { name: "Dar de baja" }),
    );
    expect(
      await within(retiring).findByText(/Este equipo ya se dio de baja/),
    ).toBeVisible();
    await user.click(within(retiring).getByRole("button", { name: "Cerrar" }));

    const faults = await sectionOf(/^Fallas/);
    await user.click(
      within(faults).getAllByRole("button", {
        name: "Marcar resuelta",
      })[0] as HTMLElement,
    );
    const resolving = await screen.findByRole("alertdialog");
    await user.click(
      within(resolving).getByRole("button", { name: "Marcar resuelta" }),
    );
    expect(
      await within(resolving).findByText(/No pudimos guardar/),
    ).toBeVisible();
    await user.click(within(resolving).getByRole("button", { name: "Cerrar" }));
    expect(screen.queryByText(/No pudimos guardar/)).not.toBeInTheDocument();
  });

  it("shows the resolved faults with who resolved or wrote them off", async () => {
    server.use(...equipmentHandlers());
    const { user } = renderAdmin("/estudio/equipos");
    const faults = await sectionOf(/^Fallas/);
    await user.click(within(faults).getByRole("radio", { name: "Resueltas" }));
    expect(
      await within(faults).findByText(
        /Resuelta por Paola Mendoza · mar 20 oct/,
      ),
    ).toBeInTheDocument();
    expect(
      within(faults).getByText("Balones · 2 dañados · Dos se reventaron."),
    ).toBeInTheDocument();
    expect(
      within(faults).getByText(/Dada de baja por Paola Mendoza · lun 19 oct/),
    ).toBeInTheDocument();
    expect(
      within(faults).queryByRole("button", { name: "Marcar resuelta" }),
    ).not.toBeInTheDocument();
    // 3-A8-13: it says how it was reported; the unit works again.
    expect(within(faults).queryByText("Fuera de servicio")).toBeNull();
  });

  it("still shows every type in a Branch without equipment", async () => {
    server.use(...equipmentHandlers({ items: [], stocks: [], open: [] }));
    const { user } = renderAdmin("/estudio/equipos");
    expect(
      await screen.findByText(
        "Sucursal Centro · 5 tipos de equipo · 0 fallas abiertas",
      ),
    ).toBeVisible();
    for (const name of ["Reformer", "Cadillac", "Mat"]) {
      expect(
        within(await typeDetail(user, name)).getByText(
          "Sin unidades en esta sucursal.",
        ),
      ).toBeInTheDocument();
    }
    expect(
      within(await typeDetail(user, "Balones")).getAllByText("0"),
    ).toHaveLength(3);
  });
});

describe("AW37 Equipos for a Coordinator", () => {
  useMockServer();
  beforeEach(() => server.use(...coordinatorHandlers()));

  it("adds units but neither creates nor edits types", async () => {
    server.use(...equipmentHandlers());
    const { user } = renderAdmin("/estudio/equipos");
    const reformers = await typeDetail(user, "Reformer");
    expect(
      within(reformers).getByRole("button", { name: "Agregar" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Nuevo tipo/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Editar/ }),
    ).not.toBeInTheDocument();
  });
});

describe("AW37 Equipos on a narrow browser", () => {
  useMockServer();
  useNarrowViewport();
  beforeEach(() => server.use(...signedInHandlers()));

  it("keeps the types and «Más» marked in the tab bar", async () => {
    server.use(...equipmentHandlers());
    const { user } = renderAdmin("/estudio/equipos");
    await typeDetail(user, "Reformer");
    expect(screen.getByRole("link", { name: "Más" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});
