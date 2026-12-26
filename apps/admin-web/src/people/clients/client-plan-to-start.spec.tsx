import { screen, within } from "@testing-library/react";
import { http } from "msw";
import { classPanelName } from "../../test/class-panel";
import { apiUrl, jsonResponse, server, useMockServer } from "../../test/msw";
import {
  acquisitionHandler,
  clientPage,
  clientRow,
  clientsPath,
  luciaDetail,
} from "../../test/people-fixtures";
import { renderAdmin } from "../../test/render-admin";
import { roster, rosterPath } from "../../test/roster-fixtures";
import {
  mondayReformer,
  nextMonday,
  sessionFormHandlers,
  sessionsPath,
} from "../../test/schedule-fixtures";
import { signedInHandlers } from "../../test/session-handlers";
import { clientCard } from "./client-card";
import { describeClosureForAdministrator } from "./close-client-account-lines";

const rocio = clientRow("Rocío Vargas", {
  planName: "8 clases",
  remainingClassAllowance: 8,
  planStartsOn: "2026-11-30",
  planEndsOn: "2026-12-29",
});
const plan = {
  id: "5b000000-0000-5000-8000-000000000009",
  planName: "8 clases",
  originalClassAllowance: 8,
  remainingClassAllowance: 8,
  startsOn: "2026-11-30",
  endsOn: "2026-12-29",
  extraClassesLine: null,
};
const rocioDetail = {
  ...luciaDetail,
  id: rocio.id,
  name: rocio.name,
  subscription: {
    status: "active" as const,
    startsLater: true,
    subscription: plan,
    nextSubscription: plan,
  },
};

// Owner, 2026-12-23 (idea 1, boards W1): a paid Plan that starts later is
// «Por empezar» wherever the studio looks for her.
describe("a Client whose paid Plan starts later", () => {
  useMockServer();
  beforeEach(() => {
    server.use(
      ...signedInHandlers(),
      acquisitionHandler(),
      http.get(apiUrl(clientsPath), () => jsonResponse(clientPage([rocio]))),
      http.get(apiUrl(`${clientsPath}/:clientId`), () =>
        jsonResponse(rocioDetail),
      ),
    );
  });

  it("tags her in the list and on her file, once, with the days of her Plan", async () => {
    const { user } = renderAdmin("/clientas");
    const row = (await screen.findByRole("cell", { name: /Rocío Vargas/ }))
      .parentElement as HTMLElement;
    expect(within(row).getByText("Por empezar")).toBeInTheDocument();
    expect(within(row).getByText("Empieza el lun 30 nov")).toBeInTheDocument();
    expect(within(row).getByText("mar 29 dic")).toBeInTheDocument();
    expect(within(row).queryByText("Activa")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Rocío Vargas" }));
    const panel = await screen.findByRole("region", { name: "Rocío Vargas" });
    expect(
      await within(panel).findByRole("img", { name: "8 de 8" }),
    ).toBeVisible();
    expect(within(panel).getAllByText("Próximo plan")).toHaveLength(1);
    expect(within(panel).queryByText("Plan actual")).toBeNull();
    expect(
      within(panel).getByText("Vigencia lun 30 nov – mar 29 dic"),
    ).toBeInTheDocument();
    expect(within(panel).queryByText(/empieza el/)).toBeNull();
    expect(
      within(panel).getByRole("button", { name: "Devolver una clase" }),
    ).toBeInTheDocument();
  });

  it("says both days on her phone card", () => {
    expect(clientCard(rocio, () => {}).lines).toEqual([
      "8 clases · le quedan 8 de 8",
      "Empieza el lun 30 nov",
      "Vence mar 29 dic",
    ]);
  });

  it("names her Plan once when her account closes", () => {
    const { ends, cancelled } = describeClosureForAdministrator(rocioDetail);
    expect(ends[0]).toBe(
      "Su plan 8 clases termina hoy, sin reembolso; pierde las 8 clases que le quedan.",
    );
    expect(cancelled.join(" ")).not.toContain("próximo plan");
  });

  it("says so in the global search", async () => {
    const { user } = renderAdmin("/clientas");
    await user.type(
      await screen.findByRole("combobox", { name: "Buscar una clienta" }),
      "Ro",
    );
    expect(
      await screen.findByRole("option", {
        name: /\+591 70011001 · 8 clases · por empezar/,
      }),
    ).toBeInTheDocument();
  });

  it.each([
    [false, "2099-01-01"],
    [true, nextMonday],
  ])("can be chosen for a class of her Plan only (%s)", async (chosen, day) => {
    server.use(
      ...sessionFormHandlers(),
      http.get(apiUrl(sessionsPath), () => jsonResponse([mondayReformer])),
      http.get(apiUrl(rosterPath(mondayReformer.id)), () =>
        jsonResponse(roster(mondayReformer.id, ["Ana Quiroga"])),
      ),
      http.get(apiUrl(clientsPath), () =>
        jsonResponse(clientPage([{ ...rocio, planStartsOn: day }])),
      ),
    );
    const { user } = renderAdmin(`/horario?week=${nextMonday}`);
    await user.click(
      await screen.findByRole("button", { name: /Reformer Pilates, 07:00/ }),
    );
    const detail = await screen.findByRole("region", { name: classPanelName });
    await user.click(
      await within(detail).findByRole("button", {
        name: "Reservar a una clienta",
      }),
    );
    const panel = await screen.findByRole("region", {
      name: "Reservar a una clienta",
    });
    await user.type(
      within(panel).getByRole("searchbox", { name: "Buscar clienta" }),
      "Ro",
    );

    const row = (await within(panel).findByText("Rocío Vargas")).closest("li")!;
    expect(
      within(row).queryAllByRole("button", { name: /^Elegir/ }),
    ).toHaveLength(chosen ? 1 : 0);
    expect(within(row).queryAllByText("Por empezar")).toHaveLength(
      chosen ? 0 : 1,
    );
    expect(within(row).queryAllByText(/^Empieza el /)).toHaveLength(
      chosen ? 0 : 1,
    );
    expect(within(row).queryByText("Sin plan activo")).toBeNull();
  });
});
