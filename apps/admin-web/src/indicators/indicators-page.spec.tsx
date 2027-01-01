import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { addMonths, boliviaMonth, monthName } from "../lib/bolivia-time";
import {
  apiUrl,
  jsonResponse,
  problemResponse,
  server,
  useMockServer,
} from "../test/msw";
import { findLoadingArea } from "../test/loading-area";
import { renderAdmin } from "../test/render-admin";
import {
  coordinatorHandlers,
  signedInHandlers,
} from "../test/session-handlers";

const kpisPath = "/api/v1/administrator/reports/kpis";
const questionsPath = "/api/v1/administrator/reports/narrative/questions";
const previous = monthName(addMonths(boliviaMonth(), -1));

const counts = {
  sessionsHeld: 84,
  occupancyPercent: 72,
  averageStudentsTimes10: 58,
  averageAttendanceTimes10: 55,
  noShowPercent: 15,
  activeClients: 41,
  newClients: 1,
  renewedClients: 17,
  renewalBase: 25,
  renewalPercent: 68,
  minimumCancellations: 10,
};
const amounts = {
  cashCentavos: 1_842_600,
  accruedCentavos: 1_294_050,
  deferredCentavos: 548_550,
  classesStillOwed: 512,
};

const months = (body: Record<string, unknown>) =>
  http.get(apiUrl(kpisPath), ({ request }) =>
    jsonResponse({
      ...body,
      month: new URL(request.url).searchParams.get("month"),
    }),
  );
const cardsOf = async () =>
  within(await screen.findByRole("list", { name: "El mes en cifras" }))
    .getAllByRole("listitem")
    .map((card) => card.textContent?.replace(/\s+/g, " "));

describe("Informes › El mes (9F)", () => {
  useMockServer();
  beforeEach(() => {
    server.use(...signedInHandlers());
    server.use(
      months({ ...counts, ...amounts }),
      http.get(apiUrl("/api/v1/administrator/recommendations"), () =>
        jsonResponse({ month: "2026-11", recommendations: [] }),
      ),
    );
  });

  it("says the month's three figures as sentences", async () => {
    renderAdmin("/informes");

    expect(await cardsOf()).toEqual([
      "De cada 10 lugares, 7 se reservaron",
      "41clientas tuvieron plan este mes",
      "De 25 planes que terminan, 17 siguieron con otro",
    ]);
    const cards = screen.getByRole("list", { name: "El mes en cifras" });
    expect(cards.querySelectorAll("[data-dot=full]")).toHaveLength(7 + 17);
    expect(cards.querySelectorAll("[data-dot=empty]")).toHaveLength(3 + 8);
    // «Informe del mes» is gone.
    expect(screen.queryByText("Informe del mes")).toBeNull();
  });

  it("says the money and the classes", async () => {
    renderAdmin("/informes");

    const money = await screen.findByRole("region", { name: "Tu dinero" });
    expect(money).toHaveTextContent("Entró este mesBs 18.426");
    expect(money).toHaveTextContent(
      "Bs 5.485,50ya te pagaron por días de plan que todavía faltan",
    );
    const classes = screen.getByRole("region", { name: "Tus clases" });
    expect(classes).toHaveTextContent(/se dieron 84 clases\./);
    expect(classes).toHaveTextContent(
      "Otras 10 se cancelaron porque hubo pocas reservas.",
    );
    expect(
      within(within(classes).getByRole("list")).getAllByRole("listitem"),
    ).toHaveLength(3);
  });

  it("keeps the technical words in the accountant's detail, closed", async () => {
    const { user } = renderAdmin("/informes");
    const toggle = await screen.findByRole("button", {
      name: "Ver detalle para mi contador",
    });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText("Devengado")).not.toBeVisible();

    await user.click(toggle);

    const rowOf = (name: string) => screen.getByText(name).parentElement;
    expect(rowOf("Cobrado")).toHaveTextContent("Bs 18.426");
    expect(rowOf("Devengado")).toHaveTextContent("Bs 12.940,50");
    expect(rowOf("Diferido")).toHaveTextContent("Bs 5.485,50");
    expect(rowOf("Ocupación")).toHaveTextContent("72 %");
    expect(rowOf("Clientas por clase")).toHaveTextContent("5,8");
    expect(rowOf("Renovación")).toHaveTextContent(
      "68 %17 de 25 planes que terminan en el mes.",
    );
  });

  it("leaves the renewal unexplained when the server does not say its base", async () => {
    server.use(months({ ...counts, ...amounts, renewalBase: undefined }));
    renderAdmin("/informes");

    expect((await cardsOf()).at(-1)).toBe("—planes terminan este mes");
    expect(screen.getByText("Renovación").parentElement?.textContent).toBe(
      "Renovación68 %",
    );
  });

  it("speaks of a past month in the past", async () => {
    const { user } = renderAdmin("/informes");
    await cardsOf();
    await user.click(screen.getByRole("button", { name: "Mes anterior" }));

    await waitFor(async () =>
      expect(await cardsOf()).toEqual([
        "De cada 10 lugares, 7 se reservaron",
        `41clientas tuvieron plan en ${previous}`,
        "De 25 planes que terminaron, 17 siguieron con otro",
      ]),
    );
    expect(
      await screen.findByText(`Nada que revisar en ${previous}.`),
    ).toBeVisible();
    expect(screen.getByRole("region", { name: "Tu dinero" })).toHaveTextContent(
      "ya te habían pagado por días de plan que todavía faltaban",
    );
  });

  it("says a month with no data, with no chart", async () => {
    server.use(
      months({
        ...counts,
        ...amounts,
        sessionsHeld: 0,
        occupancyPercent: 0,
        activeClients: 0,
        renewedClients: 0,
        renewalBase: 0,
        minimumCancellations: 0,
        cashCentavos: 0,
        deferredCentavos: 0,
      }),
    );
    renderAdmin("/informes");

    expect(await cardsOf()).toEqual([
      "No se dieron clases este mes",
      "0clientas tuvieron plan este mes",
      "0planes terminan este mes",
    ]);
    expect(
      screen.getByRole("region", { name: "Tu dinero" }),
    ).not.toHaveTextContent(/pagaron/);
    expect(screen.queryByRole("list", { name: "Clases dadas" })).toBeNull();
  });

  it("shows a Coordinator no money, detail, refresh nor question", async () => {
    server.use(...coordinatorHandlers(), months(counts));
    renderAdmin("/informes");

    expect(await cardsOf()).toHaveLength(3);
    expect(screen.queryByText("Tu dinero")).toBeNull();
    expect(screen.queryByText("Ver detalle para mi contador")).toBeNull();
    expect(screen.queryByRole("button", { name: "Actualizar" })).toBeNull();
    expect(screen.queryByText("Pregunta sobre el mes")).toBeNull();
    expect(screen.getByRole("region", { name: "Tus clases" })).toBeVisible();
  });

  it("shows the loading notice and then the error state", async () => {
    server.use(
      http.get(apiUrl(kpisPath), () =>
        problemResponse(500, "no_se_pudo", { detail: "No se pudo" }),
      ),
    );
    renderAdmin("/informes");

    expect(await findLoadingArea("Cargando el mes…")).toBeInTheDocument();
    expect(await screen.findByText("No pudimos cargar el mes.")).toBeVisible();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeVisible();
  });

  // Walkthrough finding 107: it refreshes the facts, so the figures too.
  it("reads the figures again after Actualizar", async () => {
    let recomputed = false;
    server.use(
      http.get(apiUrl(kpisPath), () =>
        jsonResponse({
          ...counts,
          ...amounts,
          activeClients: recomputed ? 42 : 41,
          month: "2026-11",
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
    await cardsOf();
    await user.click(screen.getByRole("button", { name: "Actualizar" }));

    expect(await screen.findByText("42")).toBeVisible();
  });

  // 3-A10-01: an answer names no month, so it leaves with its own.
  it("answers a question and drops the answer with the month", async () => {
    let asked: unknown;
    server.use(
      http.post(apiUrl(questionsPath), async ({ request }) => {
        asked = await request.json();
        return jsonResponse({ refused: false, answer: "Se cancelaron 10." });
      }),
    );
    const { user } = renderAdmin("/informes");
    await user.type(
      await screen.findByLabelText("Pregunta sobre el mes"),
      // The field grows with a long question, and Enter still asks it.
      "¿Cuántas se cancelaron?{Enter}",
    );
    await screen.findByText("Se cancelaron 10.");
    expect(asked).toEqual({
      month: boliviaMonth(),
      question: "¿Cuántas se cancelaron?",
    });

    await user.click(screen.getByRole("button", { name: "Mes anterior" }));
    await waitFor(() =>
      expect(screen.queryByText("Se cancelaron 10.")).toBeNull(),
    );
  });
});
