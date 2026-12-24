import { screen, within } from "@testing-library/react";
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
import { spokenDays } from "./month-findings";

const listPath = "/api/v1/administrator/recommendations";
const idOf = (n: number) =>
  `11111111-1111-4111-8111-${String(n).padStart(12, "0")}`;

type Item = { id: string; state: string } & Record<string, unknown>;
const weak = (n: number, weekday: number, trainerName = "Daniela Ortiz") => ({
  id: idOf(n),
  rule: "weak_schedule",
  subject: `${trainerName}:${weekday}`,
  period: "2026-11-01",
  detail: "Revisa el horario.",
  state: "new",
  trainerName,
  weekday,
});
const inactive = (n: number, clientName: string) => ({
  id: idOf(n),
  rule: "inactive_client",
  subject: clientName,
  period: "2026-11-01",
  detail: "Contacta a la clienta.",
  state: "new",
  clientName,
  clientId: idOf(n + 100),
});

/** The studio's findings; `refused` are the ones that cannot be settled. */
const studio = (initial: Item[], refused: string[] = []) => {
  let items = initial;
  const asked: string[] = [];
  server.use(
    http.get(apiUrl(listPath), () =>
      jsonResponse({ month: "2026-11", recommendations: items }),
    ),
    http.post(apiUrl(`${listPath}/:id/dismiss`), ({ params }) => {
      const id = String(params.id);
      asked.push(id);
      if (refused.includes(id)) return problemResponse(500, "no_se_pudo");
      items = items.map((item) =>
        item.id === id ? { ...item, state: "dismissed" } : item,
      );
      return jsonResponse(items.find((item) => item.id === id));
    }),
  );
  return asked;
};
const section = () => screen.findByRole("region", { name: "Qué puedes hacer" });
const week = [1, 2, 3, 4, 5, 6].map((weekday) => weak(weekday, weekday));

describe("Qué puedes hacer (9F)", () => {
  useMockServer();
  beforeEach(() => {
    server.use(...signedInHandlers());
    server.use(
      http.get(apiUrl("/api/v1/administrator/reports/kpis"), () =>
        jsonResponse({
          month: "2026-11",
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
        }),
      ),
    );
  });

  it("has one row per Trainer and one for the Clients", async () => {
    studio([
      ...week,
      inactive(7, "Camila Rojas"),
      inactive(8, "Lucía Méndez"),
      inactive(9, "Paola Vargas"),
    ]);
    renderAdmin("/informes");

    expect(
      await screen.findByText("Revisa el horario de Daniela Ortiz"),
    ).toBeVisible();
    const region = await section();
    expect(within(region).getAllByRole("listitem")).toHaveLength(2);
    expect(region).toHaveTextContent(
      "En promedio, menos de 3 reservas por clase, de lunes a sábado.",
    );
    expect(region).toHaveTextContent(
      "Escribe a 3 clientas que tienen plan y no reservaronCamila Rojas, Lucía Méndez y Paola Vargas.",
    );
    expect(
      within(region).getByRole("link", { name: "Ver horario" }),
    ).toHaveAttribute("href", "/horario");
    expect(
      within(region).getByRole("link", { name: "Ver clientas" }),
    ).toHaveAttribute("href", "/clientas");
  });

  it("discards every day of a Trainer at once", async () => {
    const asked = studio(week);
    const { user } = renderAdmin("/informes");
    await user.click(await screen.findByRole("button", { name: /^Descartar/ }));

    expect(await screen.findByText(/^Nada que revisar/)).toBeVisible();
    expect(asked.sort()).toEqual(week.map((item) => item.id));

    await user.click(screen.getByRole("button", { name: "Resueltas" }));
    const rows = within(await section()).getAllByRole("listitem");
    expect(rows.map((row) => row.textContent)).toEqual([
      "Revisa el horario de Daniela OrtizDescartada.",
    ]);
    await user.click(screen.getByRole("button", { name: "Pendientes" }));
    expect(screen.getByText(/^Nada que revisar/)).toBeVisible();
  });

  it("says what solved itself, one row per person", async () => {
    studio([
      { ...inactive(1, "Elena Paredes"), state: "resolved" },
      { ...weak(2, 1, "Lorena Cruz"), state: "resolved" },
      { ...weak(3, 2, "Lorena Cruz"), state: "resolved" },
      { ...inactive(4, "Camila Rojas"), state: "dismissed" },
    ]);
    const { user } = renderAdmin("/informes");
    await user.click(await screen.findByRole("button", { name: "Resueltas" }));

    const rows = within(await section()).getAllByRole("listitem");
    expect(rows.map((row) => row.textContent)).toEqual([
      "Escribe a Elena ParedesYa reservó.",
      "Revisa el horario de Lorena CruzResuelta.",
      "Escribe a Camila RojasDescartada.",
    ]);
    // Neither can be discarded nor opened any more.
    expect(within(await section()).queryByRole("link")).toBeNull();
    expect(screen.queryByRole("button", { name: /^Descartar/ })).toBeNull();
  });

  it("keeps the days that could not be discarded, and says so", async () => {
    studio([weak(1, 2), weak(2, 3), weak(3, 4)], [idOf(2)]);
    const { user } = renderAdmin("/informes");
    await user.click(await screen.findByRole("button", { name: /^Descartar/ }));

    expect(
      await screen.findByText("No pudimos descartar la recomendación."),
    ).toBeVisible();
    expect(
      await screen.findByText(
        "En promedio, menos de 3 reservas por clase, los miércoles.",
      ),
    ).toBeVisible();
  });

  it("says when it could not be refreshed", async () => {
    studio([]);
    server.use(
      http.post(apiUrl(`${listPath}/recompute`), () =>
        problemResponse(500, "no_se_pudo"),
      ),
    );
    const { user } = renderAdmin("/informes");
    await user.click(await screen.findByRole("button", { name: "Actualizar" }));

    expect(
      await screen.findByText("No pudimos actualizar las recomendaciones."),
    ).toBeVisible();
  });

  it("lets a Coordinator read it only", async () => {
    server.use(...coordinatorHandlers());
    studio(week);
    renderAdmin("/informes");

    expect(
      await screen.findByText("Revisa el horario de Daniela Ortiz"),
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: /^Descartar/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Actualizar" })).toBeNull();
  });

  it("says the days as people do", () => {
    expect(spokenDays([3, 1, 2])).toBe("de lunes a miércoles");
    expect(spokenDays([2, 4])).toBe("los martes y jueves");
    expect(spokenDays([6])).toBe("los sábados");
    expect(spokenDays([1, 2])).toBe("los lunes y martes");
  });
});
