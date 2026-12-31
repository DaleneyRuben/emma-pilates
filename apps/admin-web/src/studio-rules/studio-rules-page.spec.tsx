import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import {
  apiUrl,
  jsonResponse,
  problemResponse,
  server,
  useMockServer,
} from "../test/msw";
import { findLoadingArea } from "../test/loading-area";
import { addDays, boliviaToday, formatCivilDate } from "../lib/bolivia-time";
import { renderAdmin } from "../test/render-admin";
import { classTypesPath } from "../test/schedule-fixtures";
import {
  coordinatorHandlers,
  signedInHandlers,
} from "../test/session-handlers";
import {
  studioSettings,
  studioSettingsPath,
} from "../test/studio-settings-fixtures";

const saved: unknown[] = [];
let current = { ...studioSettings };
let movedBy: Record<string, number> = {};

const settingsHandlers = (
  save: (body: Record<string, unknown>) => Response = (body) => {
    current = {
      ...current,
      ...(body as Partial<typeof studioSettings>),
      version: current.version + 1,
      updatedAt: "2026-10-24T13:00:00.000Z",
    };
    return jsonResponse(current);
  },
) => [
  http.get(apiUrl(studioSettingsPath), () => jsonResponse(current)),
  http.get(apiUrl(`${studioSettingsPath}/opening-moves`), ({ request }) => {
    const day = new URL(request.url).searchParams.get("openingDate");
    return jsonResponse({ plans: movedBy[day ?? ""] ?? 0 });
  }),
  http.put(apiUrl(studioSettingsPath), async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    saved.push(body);
    return save(body);
  }),
];

const freeClasses = "Clases gratis que cada clienta puede regalar por mes";

const heading = () =>
  screen.findByRole("heading", { level: 1, name: "Reglas del estudio" });

describe("AW36 Reglas del estudio", () => {
  useMockServer();
  beforeEach(() => {
    saved.length = 0;
    current = { ...studioSettings };
    movedBy = {};
    server.use(...signedInHandlers());
  });

  // FIX-091 (W9 B): the global search finds Clientas only; the rail opens it.
  it("opens from the rail, as an Ajustes tab", async () => {
    server.use(...settingsHandlers());
    // The rail opens Ajustes on its first tab, Tipos de clase.
    server.use(
      http.get(apiUrl(classTypesPath), () =>
        jsonResponse({ items: [], page: 1, pageSize: 20, totalItems: 0 }),
      ),
    );
    const { user } = renderAdmin("/");

    await user.click(
      within(
        await screen.findByRole("navigation", { name: "Secciones" }),
      ).getByRole("link", { name: "Ajustes" }),
    );
    await user.click(
      within(
        await screen.findByRole("navigation", { name: "Páginas de Ajustes" }),
      ).getByRole("link", { name: "Reglas del estudio" }),
    );

    await heading();
    expect(document.title).toBe(
      "Ajustes · Reglas del estudio · Emma Pilates Studio",
    );
  });

  it("shows the branded loading state while the rules load (WEB-045)", async () => {
    server.use(
      http.get(apiUrl(studioSettingsPath), () => new Promise(() => undefined)),
    );
    renderAdmin("/ajustes/reglas-del-estudio");

    await findLoadingArea("Cargando las reglas…");
  });

  it("shows the editable values and the fixed rules", async () => {
    server.use(...settingsHandlers());
    renderAdmin("/ajustes/reglas-del-estudio");
    await heading();

    expect(
      await screen.findByLabelText("Mínimo de reservas por clase"),
    ).toHaveValue("2");
    expect(screen.getByLabelText("Impuestos sobre las ventas (%)")).toHaveValue(
      "16",
    );
    expect(screen.getByLabelText("Meses 1 a 6 (%)")).toHaveValue("80");
    expect(screen.getByLabelText("Meses 7 a 12 (%)")).toHaveValue("85");
    expect(screen.getByLabelText("Desde el mes 13 (%)")).toHaveValue("90");
    expect(screen.getByLabelText("Fecha de apertura")).toHaveValue("");
    expect(
      screen.getByLabelText("Días adelante que una clienta puede reservar"),
    ).toHaveValue("7");
    // RW-ajustes-reglas (follow-up 356, R22): under the days to book ahead.
    expect(screen.getByLabelText(freeClasses)).toHaveValue("1");
    expect(screen.getByLabelText(freeClasses)).toHaveAccessibleDescription(
      "Una por amiga.",
    );
    expect(
      screen
        .getAllByRole("textbox")
        .map((input) => (input as HTMLInputElement).labels?.[0]?.textContent)
        .slice(1, 4),
    ).toEqual([
      "Días adelante que una clienta puede reservar",
      freeClasses,
      "Impuestos sobre las ventas (%)",
    ]);

    const fixed = screen.getByRole("region", { name: "Reglas fijas" });
    // RW-ajustes-reglas-sin-tope (follow-up 333, owner 2026-12-17): no
    // weekly limit, and a late cancellation is allowed and deducts the class.
    const rule = (label: string) =>
      within(fixed).getByText(label).closest("div") as HTMLElement;
    expect(
      within(rule("Clases por semana")).getByText(
        "Sin límite · cada plan puede recomendar cuántas",
      ),
    ).toBeVisible();
    expect(
      within(rule("Ventana de cancelación")).getByText(
        "Hasta 2 h 30 antes la clase vuelve al plan; después se puede cancelar y la clase se descuenta",
      ),
    ).toBeVisible();
    expect(
      within(fixed)
        .getAllByText(/./, { selector: "dt" })
        .map((term) => term.textContent)
        .slice(0, 2),
    ).toEqual(["Clases por semana", "Ventana de cancelación"]);
    expect(within(fixed).getByText("3 h antes de cada clase")).toBeVisible();
    expect(
      within(fixed).getByText("Hasta 14 días después de la compra"),
    ).toBeVisible();
    expect(
      within(fixed).getByText(
        "40 lugares · 15 % de descuento · se pierde con más de 7 días sin plan",
      ),
    ).toBeVisible();
    expect(
      within(fixed).getByText("Bs 70 · Bs 50 para la nutricionista"),
    ).toBeVisible();
    expect(
      within(fixed).getByText(
        "1 clase de invitada por persona · +1 clase cuando la amiga compra",
      ),
    ).toBeVisible();
    expect(
      screen.getByText("Versión 3 · guardada el vie 23 oct por Paola Mendoza"),
    ).toBeVisible();
  });

  it("saves the changed values against the version it read", async () => {
    server.use(...settingsHandlers());
    const { user } = renderAdmin("/ajustes/reglas-del-estudio");
    await heading();

    const minimum = await screen.findByLabelText(
      "Mínimo de reservas por clase",
    );
    await user.clear(minimum);
    await user.type(minimum, "3");
    // Walkthrough 2026-11-04 n.º 4: dd/mm/aaaa, whatever the browser's language.
    const opening = screen.getByLabelText("Fecha de apertura");
    expect(opening).toHaveAttribute("placeholder", "dd/mm/aaaa");
    // Near enough to be saved without a question (V04-5).
    const day = addDays(boliviaToday(), 30);
    await user.type(opening, formatCivilDate(day).replaceAll("/", ""));
    expect(opening).toHaveValue(formatCivilDate(day));
    const window = screen.getByLabelText(
      "Días adelante que una clienta puede reservar",
    );
    await user.clear(window);
    await user.type(window, "14");
    const invites = screen.getByLabelText(freeClasses);
    await user.clear(invites);
    await user.type(invites, "3");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(
      await screen.findByText("Guardamos las reglas del estudio."),
    ).toBeVisible();
    expect(saved).toEqual([
      {
        expectedVersion: 3,
        minimumBookings: 3,
        taxRatePercent: 16,
        renewalTargetMonths1To6Percent: 80,
        renewalTargetMonths7To12Percent: 85,
        renewalTargetFromMonth13Percent: 90,
        openingDate: day,
        bookingWindowDays: 14,
        invitesPerHostPerMonth: 3,
      },
    ]);
    expect(await screen.findByText(/^Versión 4 ·/)).toBeVisible();
  });

  it("shows a stored opening date as dd/mm/aaaa and sends none once it is cleared", async () => {
    current = { ...studioSettings, openingDate: "2026-12-01" };
    server.use(...settingsHandlers());
    const { user } = renderAdmin("/ajustes/reglas-del-estudio");
    await heading();

    const opening = await screen.findByLabelText("Fecha de apertura");
    expect(opening).toHaveValue("01/12/2026");
    await user.clear(opening);
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() =>
      expect(saved).toEqual([expect.objectContaining({ openingDate: null })]),
    );
  });

  // Owner, 2026-12-23 (boards AP): said before saving, never when none moves.
  it("says how many Plans sold go along with a later opening", async () => {
    current = { ...studioSettings, openingDate: "2027-01-11" };
    movedBy = { "2027-01-18": 12, "2027-01-19": 1 };
    server.use(...settingsHandlers());
    const { user } = renderAdmin("/ajustes/reglas-del-estudio");
    await heading();
    const opening = await screen.findByLabelText("Fecha de apertura");
    const type = async (day: string) => {
      await user.clear(opening);
      await user.type(opening, day);
    };

    await type("18012027");
    expect(
      await screen.findByText("12 planes pasarán al lun 18 ene 2027."),
    ).toBeVisible();
    expect(saved).toEqual([]);
    await type("19012027");
    expect(
      await screen.findByText("1 plan pasará al mar 19 ene 2027."),
    ).toBeVisible();
    await type("11012027");
    await waitFor(() =>
      expect(screen.queryByText(/pasará/)).not.toBeInTheDocument(),
    );
  });

  it("says so when it cannot tell which Plans would move", async () => {
    current = { ...studioSettings, openingDate: "2027-01-11" };
    server.use(...settingsHandlers());
    server.use(
      http.get(apiUrl(`${studioSettingsPath}/opening-moves`), () =>
        problemResponse(403, "forbidden"),
      ),
    );
    const { user } = renderAdmin("/ajustes/reglas-del-estudio");
    await heading();
    const opening = await screen.findByLabelText("Fecha de apertura");
    await user.clear(opening);
    await user.type(opening, "18012027");

    expect(
      await screen.findByText(
        "No pudimos revisar si algún plan vendido cambia de fecha.",
      ),
    ).toBeVisible();
  });

  it("refuses an opening date that is not a real day before sending", async () => {
    server.use(...settingsHandlers());
    const { user } = renderAdmin("/ajustes/reglas-del-estudio");
    await heading();

    await user.type(
      await screen.findByLabelText("Fecha de apertura"),
      "31022027",
    );
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(await screen.findByText("Elige una fecha válida.")).toBeVisible();
    expect(saved).toEqual([]);
  });

  it("refuses values out of range before sending", async () => {
    server.use(...settingsHandlers());
    const { user } = renderAdmin("/ajustes/reglas-del-estudio");
    await heading();

    const minimum = await screen.findByLabelText(
      "Mínimo de reservas por clase",
    );
    await user.clear(minimum);
    await user.type(minimum, "0");
    const tax = screen.getByLabelText("Impuestos sobre las ventas (%)");
    await user.clear(tax);
    await user.type(tax, "120");
    const window = screen.getByLabelText(
      "Días adelante que una clienta puede reservar",
    );
    await user.clear(window);
    await user.type(window, "31");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(await screen.findByText("Entre 1 y 20 reservas.")).toBeVisible();
    expect(screen.getByText("Un porcentaje entre 0 y 100.")).toBeVisible();
    // 6-08: a tax of 100 % would leave the break-even at Bs 0.
    await user.clear(tax);
    await user.type(tax, "100");
    expect(
      await screen.findByText("El impuesto tiene que ser menor que 100."),
    ).toBeVisible();
    expect(screen.getByText("Entre 1 y 30 días.")).toBeVisible();
    expect(saved).toEqual([]);
  });

  it.each(["0", "11", "1,5", ""])(
    "refuses «%s» free classes a month before sending",
    async (typed) => {
      server.use(...settingsHandlers());
      const { user } = renderAdmin("/ajustes/reglas-del-estudio");
      await heading();

      const invites = await screen.findByLabelText(freeClasses);
      await user.clear(invites);
      if (typed !== "") await user.type(invites, typed);
      await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

      expect(await screen.findByText("Entre 1 y 10 clases.")).toBeVisible();
      expect(saved).toEqual([]);
    },
  );

  it.each([
    [1, "1 clase"],
    [3, "3 clases"],
  ])("lets the Coordinator read %i a month, not change it", async (n, read) => {
    current = { ...studioSettings, invitesPerHostPerMonth: n };
    server.use(...settingsHandlers(), ...coordinatorHandlers());
    renderAdmin("/ajustes/reglas-del-estudio");
    await heading();

    const rules = await screen.findByRole("region", {
      name: "Reglas configurables",
    });
    const row = within(rules).getByText(freeClasses).closest("div")!;
    expect(within(row).getByText(read)).toBeVisible();
    expect(screen.queryByLabelText(freeClasses)).not.toBeInTheDocument();
  });

  it("reloads the current values when someone saved first", async () => {
    server.use(
      ...settingsHandlers(() => {
        current = { ...current, version: 4, taxRatePercent: 13 };
        return problemResponse(409, "studio_settings_version_conflict");
      }),
    );
    const { user } = renderAdmin("/ajustes/reglas-del-estudio");
    await heading();

    const minimum = await screen.findByLabelText(
      "Mínimo de reservas por clase",
    );
    await user.clear(minimum);
    await user.type(minimum, "3");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(
      await screen.findByText(
        "Alguien guardó otras reglas mientras editabas. Te mostramos las actuales: revisa y vuelve a guardar.",
      ),
    ).toBeVisible();
    await waitFor(() =>
      expect(
        screen.getByLabelText("Impuestos sobre las ventas (%)"),
      ).toHaveValue("13"),
    );
  });

  it("tells another Role it may not see the rules", async () => {
    server.use(
      http.get(apiUrl(studioSettingsPath), () =>
        problemResponse(403, "administration_access_denied"),
      ),
    );
    renderAdmin("/ajustes/reglas-del-estudio");
    await heading();

    expect(
      await screen.findByText("No tienes permiso para ver esta sección."),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Guardar cambios" }),
    ).not.toBeInTheDocument();
  });

  // 3-A9-03: the notice hides by itself, so a second save draws a new one.
  it("confirms every save, not only the first", async () => {
    server.use(...settingsHandlers());
    const { user } = renderAdmin("/ajustes/reglas-del-estudio");
    await heading();
    const save = async (value: string) => {
      const minimum = await screen.findByLabelText(
        "Mínimo de reservas por clase",
      );
      await user.clear(minimum);
      await user.type(minimum, value);
      await user.click(screen.getByRole("button", { name: "Guardar cambios" }));
    };
    const notice = () => screen.getByText("Guardamos las reglas del estudio.");

    await save("3");
    await screen.findByText("Guardamos las reglas del estudio.");
    const first = notice();
    await save("4");
    await waitFor(() => expect(notice()).not.toBe(first));
  });
});
