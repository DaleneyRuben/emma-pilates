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
  andreaReferredCamila,
  andreaReferredValeria,
  referralPage,
  referralRow,
  referralsPath,
} from "../../test/oversight-fixtures";
import { compactCard } from "../../test/compact-card";
import { renderAdmin } from "../../test/render-admin";
import { signedInHandlers } from "../../test/session-handlers";
import { useNarrowViewport } from "../../test/viewport";
import { expectLoadingArea } from "../../test/loading-area";

const reads: URLSearchParams[] = [];
const referralTable = (respond: (params: URLSearchParams) => Response) =>
  http.get(apiUrl(referralsPath), ({ request }) => {
    const params = new URL(request.url).searchParams;
    reads.push(params);
    return respond(params);
  });

const path = "/promociones/referidos";
/** The row that names `referred` under the Client who brought her. */
const findReferral = async (referred: string) =>
  (await screen.findByText(new RegExp(`^${referred}`))).closest(
    "tr",
  ) as HTMLElement;
const heading = () =>
  screen.findByRole("heading", { level: 1, name: "Referidos" });

describe("AW26 Referidos on a desktop browser", () => {
  useMockServer();
  beforeEach(() => {
    reads.length = 0;
    server.use(...signedInHandlers());
  });

  it("lists every Referral of the studio read-only with the studio count and no Credit state (PAY-005)", async () => {
    server.use(
      referralTable(() =>
        jsonResponse(
          referralPage([andreaReferredValeria, andreaReferredCamila], {
            totalItems: 34,
          }),
        ),
      ),
    );
    const { user } = renderAdmin(path);
    await heading();

    expectLoadingArea("Cargando referidos…");
    const pending = compactCard(await findReferral("Valeria Terceros"));
    expect(pending.title).toBe("Andrea Céspedes");
    expect(pending.detail).toContain("3 referidas en total");
    expect(pending.detail).toContain("Valeria Terceros");
    expect(pending.detail).toContain("se registró mar 11 ago");
    expect(screen.queryByText("Pendiente")).not.toBeInTheDocument();
    const awarded = await findReferral("Camila Vargas Ortiz");
    expect(screen.queryByText(/crédito/i)).not.toBeInTheDocument();
    expect(screen.getByText("34 referidos")).toBeVisible();
    expect(screen.getByText("Mostrando 1–20 de 34 referidos")).toBeVisible();
    expect(screen.queryByRole("button", { name: /Nuevo/ })).toBeNull();

    await user.click(within(awarded).getByText(/Camila Vargas Ortiz/));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(Object.fromEntries(reads[0] ?? [])).toEqual({
      page: "1",
      pageSize: "20",
    });
  });

  // FIX-060 (walkthrough finding 86): whether the friend bought, and whether
  // her host got the extra class.
  it("says when the friend first bought and where the extra class stands", async () => {
    server.use(
      referralTable(() =>
        jsonResponse(
          referralPage([
            andreaReferredCamila,
            andreaReferredValeria,
            referralRow("03", "Lucía Fernández", "Elena Prueba", {
              firstPurchaseAt: "2026-11-15T23:30:00.000Z",
              inviteReward: "owed",
              inviteRewardGrantedAt: null,
            }),
          ]),
        ),
      ),
    );
    renderAdmin(path);

    const bought = compactCard(await findReferral("Camila Vargas"));
    expect(bought.detail).toContain("compró mar 4 ago");
    expect(bought.status).toBe("Sumada el mar 4 ago");
    const waiting = compactCard(await findReferral("Valeria Terceros"));
    expect(waiting.detail).toContain("todavía no compró");
    expect(waiting.status).toBeNull();
    const owed = compactCard(await findReferral("Elena Prueba"));
    // 19:30 on 15 November in Bolivia.
    expect(owed.detail).toContain("compró dom 15 nov");
    expect(owed.status).toBe("Se suma con su próximo plan");
  });

  it("names a referrer's single Referral in the singular", async () => {
    server.use(
      referralTable(() =>
        jsonResponse(
          referralPage(
            [referralRow("03", "Mariana Paz Suárez", "Lucía Mendoza")],
            {
              awardedCount: 1,
              pendingCount: 0,
            },
          ),
        ),
      ),
    );
    renderAdmin(path);

    expect(await screen.findByText("1 referida en total")).toBeVisible();
    expect(screen.getByText("1 referido")).toBeVisible();
  });

  it("searches either Client by name and keeps the search in the address", async () => {
    server.use(
      referralTable((params) =>
        jsonResponse(
          params.get("query") === "valeria"
            ? referralPage([andreaReferredValeria])
            : referralPage([andreaReferredValeria, andreaReferredCamila]),
        ),
      ),
    );
    const { router, user } = renderAdmin(`${path}?page=2`);
    await findReferral("Camila Vargas Ortiz");

    await user.type(
      screen.getByRole("searchbox", { name: "Buscar por nombre de clienta" }),
      "valeria",
    );

    await waitFor(() =>
      expect(screen.queryByText(/Camila Vargas Ortiz/)).not.toBeInTheDocument(),
    );
    expect(reads.at(-1)?.get("query")).toBe("valeria");
    expect(reads.at(-1)?.get("page")).toBe("1");
    expect(router.state.matches.at(-1)?.search).toEqual({
      page: 1,
      pageSize: 20,
      q: "valeria",
    });
    // The studio counts do not follow the search.
    expect(screen.getByText("34 referidos")).toBeVisible();
  });

  it("says a search found nothing without offering to create a Referral", async () => {
    server.use(referralTable(() => jsonResponse(referralPage([]))));
    renderAdmin(`${path}?q=rodrigues`);

    expect(
      await screen.findByText("No se encontró ningún referido."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Revisa cómo escribiste el nombre de la clienta."),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Un referido nace cuando una clienta se registra con el código de otra.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    // FIX-090: an empty list draws no page buttons.
    expect(
      screen.queryByRole("button", { name: "Siguiente" }),
    ).not.toBeInTheDocument();
  });

  it("says when the studio has no Referrals yet", async () => {
    server.use(
      referralTable(() =>
        jsonResponse(referralPage([], { awardedCount: 0, pendingCount: 0 })),
      ),
    );
    renderAdmin(path);

    expect(
      await screen.findByText("Todavía no hay referidos."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Todavía no hay referidos en el estudio"),
    ).toBeVisible();
  });

  it("offers a retry when the list cannot load", async () => {
    server.use(referralTable(() => problemResponse(500, "unexpected_error")));
    renderAdmin(path);

    expect(
      await screen.findByText(
        "No pudimos cargar los referidos.",
        {},
        { timeout: 5_000 },
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeEnabled();
  });

  it("tells an Administrator who lost access that the page is not theirs", async () => {
    server.use(
      referralTable(() => problemResponse(403, "administration_access_denied")),
    );
    renderAdmin(path);

    expect(
      await screen.findByText("No tienes permiso para ver esta sección."),
    ).toBeInTheDocument();
  });

  it("is studio-wide: «Todo el estudio», and reads no Branch", async () => {
    server.use(
      referralTable(() => jsonResponse(referralPage([andreaReferredCamila]))),
    );
    renderAdmin(path);
    await findReferral("Camila Vargas Ortiz");

    expect(
      within(screen.getByRole("banner")).getByText("Todo el estudio"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /^Sucursal/ }),
    ).not.toBeInTheDocument();
    expect(reads).toHaveLength(1);
    expect(reads[0]?.has("branchId")).toBe(false);
  });
});

describe("AW26 Referidos on a narrow browser", () => {
  useMockServer();
  useNarrowViewport();
  beforeEach(() => server.use(...signedInHandlers()));

  it("keeps the search above one labelled card per Referral", async () => {
    server.use(
      referralTable(() => jsonResponse(referralPage([andreaReferredValeria]))),
    );
    renderAdmin(path);

    const card = compactCard(await findReferral("Valeria Terceros"));
    expect(card).toMatchObject({ compact: true, labels: 0 });
    expect(card.detail).toContain("Valeria Terceros");
    expect(
      screen.getByRole("searchbox", { name: "Buscar por nombre de clienta" }),
    ).toBeVisible();
  });
});
