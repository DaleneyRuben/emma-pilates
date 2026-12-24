import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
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
import { findLoadingArea } from "../test/loading-area";

const kpisPath = "/api/v1/administrator/reports/kpis";
const narrativePath = "/api/v1/administrator/reports/narrative";
const questionsPath = "/api/v1/administrator/reports/narrative/questions";

const counts = {
  sessionsHeld: 2,
  occupancyPercent: 59,
  averageStudentsTimes10: 65,
  averageAttendanceTimes10: 55,
  noShowPercent: 15,
  activeClients: 2,
  newClients: 1,
  renewedClients: 1,
  renewalPercent: 50,
};

const amounts = {
  cashCentavos: 30_000,
  accruedCentavos: 12_000,
  deferredCentavos: 27_000,
  classesStillOwed: 5,
};

const months = (body: Record<string, unknown>) =>
  http.get(apiUrl(kpisPath), ({ request }) => {
    const month = new URL(request.url).searchParams.get("month");
    return jsonResponse({ ...body, month });
  });

const narrative = {
  paragraphs: [
    "En octubre de 2026 se dictaron 20 clases, con una ocupación del 59 %. Había 8 clientas activas.",
    "La renovación del mes fue del 50 %.",
  ],
  actions: [
    {
      text: "Contacta a la clienta: tiene un plan vigente y no reservó este mes.",
      because:
        "Contacta a la clienta: tiene un plan vigente y no reservó este mes.",
    },
  ],
};

const narrativeHandlers = () => [
  http.get(apiUrl(narrativePath), () => jsonResponse(narrative)),
];

const noRecommendations = () =>
  http.get(apiUrl("/api/v1/administrator/recommendations"), () =>
    jsonResponse({ month: "2026-11", recommendations: [] }),
  );

describe("AW39 Indicadores", () => {
  useMockServer();
  beforeEach(() => {
    server.use(
      ...signedInHandlers(),
      ...narrativeHandlers(),
      // Follow-up 232: El mes also carries the month's recommendations.
      noRecommendations(),
    );
  });

  it("shows the count tiles, the money figures, and a three-month chart for an Administrator", async () => {
    server.use(months({ month: "2026-10", ...counts, ...amounts }));
    renderAdmin("/informes");

    expect(
      await screen.findByRole("heading", { level: 1, name: "El mes" }),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "El mes" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    const occupancy = await screen.findByRole("region", { name: "Ocupación" });
    expect(within(occupancy).getByText("59 %")).toBeVisible();
    expect(
      within(
        screen.getByRole("region", { name: "Clientas por clase" }),
      ).getByText("6,5"),
    ).toBeVisible();
    expect(
      within(
        screen.getByRole("region", { name: "Clientas activas" }),
      ).getByText("2"),
    ).toBeVisible();
    expect(
      within(screen.getByRole("region", { name: "Renovación" })).getByText(
        "50 %",
      ),
    ).toBeVisible();
    expect(
      within(screen.getByRole("region", { name: "Cobrado" })).getByText(
        "Bs 300",
      ),
    ).toBeVisible();
    expect(
      within(screen.getByRole("region", { name: "Devengado" })).getByText(
        "Bs 120",
      ),
    ).toBeVisible();
    expect(
      within(screen.getByRole("region", { name: "Diferido" })).getByText(
        "Bs 270",
      ),
    ).toBeVisible();
    expect(
      screen.getByRole("figure", { name: "Clases dictadas" }),
    ).toBeVisible();
    // FIX-091 (W6 B): the recommendations follow the four figures; the money,
    // the chart and the month's report come after them.
    const recommendations = screen.getByRole("region", {
      name: "Recomendaciones del mes",
    });
    const follows = (node: HTMLElement) =>
      recommendations.compareDocumentPosition(node) &
      Node.DOCUMENT_POSITION_FOLLOWING;
    expect(
      occupancy.compareDocumentPosition(recommendations) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      follows(screen.getByRole("region", { name: "Cobrado" })),
    ).toBeTruthy();
    expect(
      follows(screen.getByRole("figure", { name: "Clases dictadas" })),
    ).toBeTruthy();
  });

  it("shows the month's report and answers a question for an Administrator", async () => {
    server.use(
      months({ month: "2026-10", ...counts, ...amounts }),
      ...narrativeHandlers(),
    );
    const { user } = renderAdmin("/informes");

    expect(
      await screen.findByRole("region", { name: "Informe del mes" }),
    ).toBeVisible();
    expect(
      await screen.findByText(
        /se dictaron 20 clases, con una ocupación del 59 %/,
      ),
    ).toBeVisible();
    expect(
      within(screen.getByRole("list", { name: "Acciones" })).getByText(
        "Contacta a la clienta: tiene un plan vigente y no reservó este mes.",
      ),
    ).toBeVisible();

    const asked: string[] = [];
    server.use(
      http.post(apiUrl(questionsPath), async ({ request }) => {
        asked.push(await request.text());
        return jsonResponse({
          refused: false,
          answer: "La ocupación del mes fue del 59 %.",
        });
      }),
    );
    await user.click(screen.getByRole("button", { name: "Preguntar" }));
    expect(asked).toEqual([]);

    await user.type(
      screen.getByLabelText("Pregunta sobre el mes"),
      "ocupación",
    );
    await user.click(screen.getByRole("button", { name: "Preguntar" }));
    expect(
      await screen.findByText("La ocupación del mes fue del 59 %."),
    ).toBeVisible();
    expect(asked).toHaveLength(1);
  });

  it("never asks for the report on a Coordinator's page (6-04)", async () => {
    let reads = 0;
    server.use(
      ...coordinatorHandlers(),
      months({ month: "2026-10", ...counts }),
      http.get(apiUrl(narrativePath), () => {
        reads += 1;
        return problemResponse(403, "studio_access_denied");
      }),
    );
    renderAdmin("/informes");

    expect(
      await screen.findByRole("region", { name: "Ocupación" }),
    ).toBeVisible();
    expect(reads).toBe(0);
  });

  it("hides the report when the narrative answers 403 and keeps the count tiles", async () => {
    server.use(
      months({ month: "2026-10", ...counts }),
      http.get(apiUrl(narrativePath), () =>
        problemResponse(403, "studio_access_denied"),
      ),
    );
    renderAdmin("/informes");

    expect(
      await screen.findByRole("region", { name: "Ocupación" }),
    ).toBeVisible();
    await waitFor(() =>
      expect(
        screen.queryByRole("region", { name: "Informe del mes" }),
      ).toBeNull(),
    );
    expect(screen.queryByLabelText("Pregunta sobre el mes")).toBeNull();
  });

  it("shows the no-classes paragraph when the month held none", async () => {
    server.use(
      months({
        month: "2026-10",
        ...counts,
        ...amounts,
        sessionsHeld: 0,
        occupancyPercent: 0,
      }),
      http.get(apiUrl(narrativePath), () =>
        jsonResponse({
          paragraphs: ["En octubre de 2026 no se dictaron clases."],
          actions: [],
        }),
      ),
    );
    renderAdmin("/informes");

    expect(
      await screen.findByText("En octubre de 2026 no se dictaron clases."),
    ).toBeVisible();
    expect(screen.queryByRole("list", { name: "Acciones" })).toBeNull();
  });

  it("shows the loading notice while the report is pending", async () => {
    server.resetHandlers();
    server.use(
      ...signedInHandlers(),
      months({ month: "2026-10", ...counts, ...amounts }),
      http.get(apiUrl(narrativePath), () => new Promise(() => undefined)),
      noRecommendations(),
    );
    renderAdmin("/informes");

    await findLoadingArea("Cargando el informe…");
    expect(screen.getByRole("region", { name: "Ocupación" })).toBeVisible();
  });

  it("hides every money figure when the payload has no centavo keys", async () => {
    server.use(months({ month: "2026-10", ...counts }));
    renderAdmin("/informes");

    expect(
      await screen.findByRole("region", { name: "Ocupación" }),
    ).toBeVisible();
    expect(screen.queryByText(/Bs/)).toBeNull();
    expect(screen.queryByRole("region", { name: "Cobrado" })).toBeNull();
    expect(screen.queryByRole("region", { name: "Devengado" })).toBeNull();
    expect(screen.queryByRole("region", { name: "Diferido" })).toBeNull();
  });

  it("says the month had no classes and draws no chart when none were held", async () => {
    server.use(
      months({
        month: "2026-10",
        ...counts,
        sessionsHeld: 0,
        occupancyPercent: 0,
      }),
    );
    renderAdmin("/informes");

    expect(
      await screen.findByText("Sin clases dictadas en este mes."),
    ).toBeVisible();
    expect(
      screen.queryByRole("figure", { name: "Clases dictadas" }),
    ).toBeNull();
  });

  it("shows no renewal when no plan ended that month (3-A10-05)", async () => {
    server.use(
      months({
        month: "2026-10",
        ...counts,
        renewalPercent: 0,
        renewalBase: 0,
      }),
    );
    renderAdmin("/informes");
    const renewal = await screen.findByRole("region", { name: "Renovación" });
    expect(within(renewal).getByText("—")).toBeVisible();
    expect(within(renewal).getByText("Ningún plan terminó")).toBeVisible();
  });

  it("shows the error state and retries", async () => {
    server.use(
      http.get(apiUrl(kpisPath), () =>
        problemResponse(500, "no_se_pudo", { detail: "No se pudo" }),
      ),
    );
    renderAdmin("/informes");

    expect(
      await screen.findByText("No pudimos cargar los indicadores."),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeVisible();
  });

  // Walkthrough finding 107: «Recalcular» refreshes the facts, so the tiles
  // read again with the recommendations.
  it("reads the tiles again after Recalcular", async () => {
    let recomputed = false;
    server.use(
      http.get(apiUrl(kpisPath), ({ request }) =>
        jsonResponse({
          ...counts,
          ...amounts,
          occupancyPercent: recomputed ? 41 : 0,
          month: new URL(request.url).searchParams.get("month"),
        }),
      ),
      http.post(
        apiUrl("/api/v1/administrator/recommendations/recompute"),
        () => {
          recomputed = true;
          return jsonResponse({ month: "2026-11", written: 0 });
        },
      ),
    );
    const { user } = renderAdmin("/informes");
    const occupancy = await screen.findByRole("region", { name: "Ocupación" });
    expect(occupancy).toHaveTextContent("0 %");

    await user.click(screen.getByRole("button", { name: "Recalcular" }));

    expect(
      await within(
        await screen.findByRole("region", { name: "Ocupación" }),
      ).findByText("41 %"),
    ).toBeVisible();
  });

  // 3-A10-01: an answer names no month, so it leaves with its own.
  it("drops the answer when another month is shown", async () => {
    server.use(
      months({ month: "2026-10", ...counts, ...amounts }),
      http.post(apiUrl(questionsPath), () =>
        jsonResponse({ refused: false, answer: "Fue del 59 %." }),
      ),
    );
    const { user } = renderAdmin("/informes");
    await user.type(
      await screen.findByLabelText("Pregunta sobre el mes"),
      "ocupación",
    );
    await user.click(screen.getByRole("button", { name: "Preguntar" }));
    await screen.findByText("Fue del 59 %.");

    await user.click(screen.getByRole("button", { name: "Mes anterior" }));
    await waitFor(() => expect(screen.queryByText("Fue del 59 %.")).toBeNull());
  });
});
