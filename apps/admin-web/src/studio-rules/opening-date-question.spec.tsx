import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { stopClockAt } from "../test/fixed-now";
import {
  apiUrl,
  jsonResponse,
  problemResponse,
  server,
  useMockServer,
} from "../test/msw";
import { renderAdmin } from "../test/render-admin";
import {
  coordinatorHandlers,
  signedInHandlers,
} from "../test/session-handlers";
import {
  studioSettings,
  studioSettingsPath,
} from "../test/studio-settings-fixtures";

const movesPath = apiUrl(`${studioSettingsPath}/opening-moves`);

// V04-5: an Opening Date typed with the wrong year moves the Plans sold, and
// correcting it does not bring them back, so an unusual one asks first.
describe("an Opening Date far ahead or already past", () => {
  useMockServer();
  let saved: Record<string, unknown>[];
  let current: typeof studioSettings;
  let plans: number;

  beforeEach(() => {
    // 23:30 on 27 November in La Paz, already the 28th in UTC.
    stopClockAt("2026-11-28T03:30:00.000Z");
    saved = [];
    plans = 0;
    current = { ...studioSettings, openingDate: "2027-01-11" };
    server.use(...signedInHandlers());
    server.use(
      http.get(apiUrl(studioSettingsPath), () => jsonResponse(current)),
      http.get(movesPath, () => jsonResponse({ plans })),
      http.put(apiUrl(studioSettingsPath), async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>;
        saved.push(body);
        current = {
          ...current,
          openingDate: body.openingDate as string | null,
          version: current.version + 1,
        };
        return jsonResponse(current);
      }),
    );
  });
  afterEach(() => jest.useRealTimers());

  const saveDate = async (typed: string | null) => {
    const { user } = renderAdmin("/ajustes/reglas-del-estudio");
    const opening = await screen.findByLabelText("Fecha de apertura");
    if (typed !== null) {
      await user.clear(opening);
      await user.type(opening, typed);
    }
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));
    return user;
  };
  const question = (name: string) => screen.findByRole("alertdialog", { name });

  it("says the days left and the Plans that move, and saves only once confirmed", async () => {
    plans = 12;
    const user = await saveDate("18012028");

    const sheet = await question("¿Abrir el mar 18 ene 2028?");
    expect(
      within(sheet).getByText(
        "Faltan 417 días. 12 planes pasarán a esa fecha, y corregirla después no los devuelve a su día.",
      ),
    ).toBeVisible();
    expect(
      screen.getByText("12 planes pasarán al mar 18 ene 2028."),
    ).toBeInTheDocument();
    expect(saved).toEqual([]);

    await user.click(
      within(sheet).getByRole("button", { name: "Sí, guardar la fecha" }),
    );
    expect(
      await screen.findByText("Guardamos las reglas del estudio."),
    ).toBeVisible();
    expect(saved).toEqual([
      expect.objectContaining({ openingDate: "2028-01-18" }),
    ]);
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it.each([
    [0, "Faltan 417 días."],
    [
      1,
      "Faltan 417 días. 1 plan pasará a esa fecha, y corregirla después no lo devuelve a su día.",
    ],
  ])("says what happens to %i Plans", async (count, line) => {
    plans = count;
    await saveDate("18012028");

    const sheet = await question("¿Abrir el mar 18 ene 2028?");
    expect(within(sheet).getByText(line)).toBeVisible();
  });

  it("does not hide that it could not tell which Plans move", async () => {
    server.use(http.get(movesPath, () => problemResponse(403, "forbidden")));
    await saveDate("18012028");

    const sheet = await question("¿Abrir el mar 18 ene 2028?");
    expect(
      within(sheet).getByText(
        "Faltan 417 días. No pudimos revisar si algún plan vendido cambia de fecha.",
      ),
    ).toBeVisible();
  });

  it("says a past date opens booking today", async () => {
    await saveDate("18012026");

    const sheet = await question("¿Abrir el dom 18 ene 2026?");
    expect(
      within(sheet).getByText(
        "Esa fecha ya pasó. Al guardar, las clientas pueden reservar desde hoy.",
      ),
    ).toBeVisible();
    expect(saved).toEqual([]);
  });

  it("keeps what was typed and saves nothing when the question is closed", async () => {
    const user = await saveDate("18012028");
    const sheet = await question("¿Abrir el mar 18 ene 2028?");
    await user.click(within(sheet).getByRole("button", { name: "Cerrar" }));

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
    expect(screen.getByLabelText("Fecha de apertura")).toHaveValue(
      "18/01/2028",
    );
    expect(saved).toEqual([]);
  });

  // The days are La Paz's: today is still the 27th there.
  it.each([
    ["today", "27112026", "2026-11-27"],
    ["90 days ahead", "25022027", "2027-02-25"],
  ])("saves %s without asking", async (_when, typed, date) => {
    await saveDate(typed);
    await waitFor(() =>
      expect(saved).toEqual([expect.objectContaining({ openingDate: date })]),
    );
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it.each([
    ["91 days ahead", "26022027", "¿Abrir el vie 26 feb 2027?"],
    ["yesterday", "26112026", "¿Abrir el jue 26 nov 2026?"],
  ])("asks for %s", async (_when, typed, title) => {
    await saveDate(typed);
    expect(await question(title)).toBeVisible();
    expect(saved).toEqual([]);
  });

  it.each(["2028-01-18", "2026-01-18"])(
    "does not ask about %s when it was already saved",
    async (openingDate) => {
      current = { ...current, openingDate };
      await saveDate(null);
      await waitFor(() => expect(saved).toHaveLength(1));
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    },
  );

  it("shows the Coordinator the year too", async () => {
    server.use(...coordinatorHandlers());
    server.use(
      http.get(apiUrl(studioSettingsPath), () => jsonResponse(current)),
    );
    renderAdmin("/ajustes/reglas-del-estudio");

    const rules = await screen.findByRole("region", {
      name: "Reglas configurables",
    });
    expect(within(rules).getByText("lun 11 ene 2027")).toBeVisible();
  });
});
