import { screen, waitFor, within } from "@testing-library/react";
import type { RecommendationDto } from "@pilates/api-contracts";
import { http } from "msw";
import { suppliesPath } from "../test/back-office-fixtures";
import { equipetrol } from "../test/booking-handlers";
import { contactAlertsCount } from "../test/home-fixtures";
import {
  emptyIncome,
  freezesPath,
  payStatementsPath,
  recommendationsPath,
} from "../test/home-handlers";
import { boliviaToday } from "../lib/bolivia-time";
import { apiUrl, jsonResponse, server, useMockServer } from "../test/msw";
import { pendingBadgeHandler } from "../test/payment-fixtures";
import { incomeReportPath } from "../test/report-fixtures";
import { sessionsPath } from "../test/schedule-fixtures";
import { findLoadingArea } from "../test/loading-area";
import { renderAdmin } from "../test/render-admin";
import {
  coordinatorHandlers,
  signedInHandlers,
} from "../test/session-handlers";

const freeze = {
  id: "freeze-1",
  clientName: "Valeria Quiroga",
  planName: "Paquete de 12 clases",
  startsOn: "2026-11-10",
  endsOn: "2026-11-24",
  reason: "Viaje",
  state: "requested",
};

const draftStatement = {
  id: "statement-1",
  staffMemberId: "emma",
  staffMemberName: "Emma Vargas",
  month: "2026-11-01",
  periodStart: "2026-11-01",
  periodEnd: "2026-12-01",
  approvableOn: "2026-12-01",
  state: "draft",
  totalCentavos: 6_500,
  salaryPaymentId: null,
  lines: [],
};

const weakSchedule = (
  id: string,
  trainerName: string,
  weekday: number,
  state: RecommendationDto["state"] = "new",
): RecommendationDto => ({
  id,
  rule: "weak_schedule",
  subject: `${trainerName}:${weekday}`,
  period: "2026-11",
  detail: "Revisa el horario: promedia 1 alumna en 4 clases.",
  state,
  trainerName,
  weekday,
});

const inactiveClient = (
  id: string,
  clientName: string,
  state: RecommendationDto["state"] = "new",
): RecommendationDto => ({
  id,
  rule: "inactive_client",
  subject: id,
  period: "2026-11",
  detail: "Contacta a la clienta: tiene un plan vigente y no reservó este mes.",
  state,
  clientId: id,
  clientName,
});

// P01, P01b, P01c (WEB-043): the three summaries, the pending list with the
// tab that settles each row, and the month's recommendations.
describe("Inicio for the Administrator", () => {
  useMockServer();
  beforeEach(() => server.use(...signedInHandlers()));

  it("shows what waits as tiles, each one the link that settles it", async () => {
    server.use(
      pendingBadgeHandler(2),
      contactAlertsCount(1),
      http.get(apiUrl(freezesPath), () => jsonResponse([freeze])),
      http.get(apiUrl(payStatementsPath), () => jsonResponse([draftStatement])),
    );
    renderAdmin("/");

    const pending = await screen.findByRole("region", { name: "Por resolver" });
    const links = await within(pending).findAllByRole("link");
    expect(
      links.map((link) => [link.textContent, link.getAttribute("href")]),
    ).toEqual([
      ["2 Pagos por revisar Por QR, desde la app", "/dinero/pagos"],
      ["1 Pausa por decidir Pedida desde la app", "/clientas/congelamientos"],
      [
        "1 Clienta para contactar Primeros 90 días sin reservar",
        "/clientas/para-contactar",
      ],
      [
        expect.stringMatching(/^1 Sueldo por aprobar \S+ de \d{4}$/),
        "/dinero/sueldos",
      ],
    ]);
  });

  it("says everything is up to date when nothing waits", async () => {
    renderAdmin("/");

    const pending = await screen.findByRole("region", { name: "Por resolver" });
    expect(
      within(pending).getByText("Todo al día: nada espera tu respuesta."),
    ).toBeVisible();
    expect(within(pending).queryByRole("link")).toBeNull();
  });

  it("shows the branded loading state, not «Todo al día», until it knows what waits (WEB-045)", async () => {
    server.use(
      http.get(apiUrl(freezesPath), () => new Promise(() => undefined)),
    );
    renderAdmin("/");

    await findLoadingArea("Cargando el inicio…");
    expect(screen.getByRole("heading", { level: 1 })).toBeVisible();
    expect(screen.queryByRole("region", { name: "Por resolver" })).toBeNull();
    expect(screen.queryByText("Nada por resolver.")).toBeNull();
    expect(screen.queryAllByRole("status")).toHaveLength(1);
  });

  it("keeps its cards while another Branch's counts load (WEB-045)", async () => {
    server.use(
      http.get(apiUrl(suppliesPath), ({ request }) =>
        new URL(request.url).searchParams.get("branchId") === equipetrol.id
          ? new Promise(() => undefined)
          : undefined,
      ),
    );
    const { user } = renderAdmin("/");
    await screen.findByRole("region", { name: "Por resolver" });

    await user.click(
      await screen.findByRole("button", { name: "Sucursal Centro" }),
    );
    await user.click(
      within(await screen.findByRole("dialog", { name: "Sucursal" })).getByRole(
        "option",
        { name: /Equipetrol/ },
      ),
    );

    await within(screen.getByRole("main")).findByText("Sucursal Equipetrol");
    expect(screen.getByRole("region", { name: "Por resolver" })).toBeVisible();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("shows what was collected today for the whole studio", async () => {
    const ranges: string[] = [];
    server.use(
      pendingBadgeHandler(2),
      http.get(apiUrl(incomeReportPath), ({ request }) => {
        const url = new URL(request.url);
        ranges.push(`${url.searchParams.get("from")}`);
        return jsonResponse(emptyIncome(50_250, 30_000));
      }),
    );
    renderAdmin("/");

    const money = await screen.findByRole("region", { name: "Cobrado hoy" });
    expect(await within(money).findByText("Bs 802,50")).toBeVisible();
    expect(
      within(money)
        .getAllByRole("definition")
        .map((amount) => amount.textContent),
    ).toEqual(["Bs 502,50", "Bs 300"]);
    expect(
      within(money).getByText("2 QR por revisar, aún no cuentan"),
    ).toBeVisible();
    expect(
      within(money).getByRole("link", { name: "Ver pagos" }),
    ).toHaveAttribute("href", "/dinero/pagos");
    expect(new Set(ranges).size).toBe(1);
  });

  it("says there are no classes today, and draws no list of them", async () => {
    renderAdmin("/");

    const today = await screen.findByRole("region", { name: "Hoy" });
    expect(await within(today).findByText("Sin clases hoy.")).toBeVisible();
    expect(within(today).getByText("Sucursal Centro")).toBeVisible();
    expect(
      within(today).getByRole("link", { name: "Ver horario" }),
    ).toHaveAttribute("href", "/horario");
    expect(screen.queryByRole("region", { name: "Clases de hoy" })).toBeNull();
  });

  it("leads with today's bookings and lists the classes with their places", async () => {
    const today = boliviaToday();
    const session = (hour: number, booked: number, classTypeName: string) => ({
      id: `session-${hour}`,
      startsAt: `${today}T${hour + 4}:00:00.000Z`,
      endsAt: `${today}T${hour + 5}:00:00.000Z`,
      classTypeName,
      trainerName: "Daniela Ortiz",
      bookedCount: booked,
      capacity: 10,
    });
    server.use(
      http.get(apiUrl(sessionsPath), () =>
        jsonResponse([
          session(18, 9, "Reformer Pilates"),
          session(9, 10, "Mat Pilates"),
          session(11, 3, "Reformer Pilates"),
        ]),
      ),
    );
    renderAdmin("/");

    const hero = await screen.findByRole("region", { name: "Hoy" });
    expect(await within(hero).findByText("22 reservas")).toBeVisible();
    expect(within(hero).getByText("Hoy · 3 clases")).toBeVisible();
    expect(within(hero).getByText("73 % de ocupación")).toBeVisible();
    expect(within(hero).getByText("De 09:00 a 19:00")).toBeVisible();
    expect(
      within(screen.getByRole("region", { name: "Clases de hoy" }))
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual([
      "09:00 Mat Pilates Daniela OrtizLlena",
      "11:00 Reformer Pilates Daniela Ortiz7 lugares",
      "18:00 Reformer Pilates Daniela Ortiz1 lugar",
    ]);
  });

  it("says when it could not read today's classes", async () => {
    server.use(
      http.get(apiUrl(sessionsPath), () => new Response(null, { status: 500 })),
    );
    renderAdmin("/");

    expect(
      await screen.findByText("No pudimos cargar las clases de hoy."),
    ).toBeVisible();
    expect(screen.queryByText("Sin clases hoy.")).toBeNull();
  });

  it("groups the month's recommendations, hides settled ones, and shows at most three", async () => {
    server.use(
      http.get(apiUrl(recommendationsPath), () =>
        jsonResponse({
          month: "2026-11",
          recommendations: [
            ...[1, 2, 3, 4, 5, 6].map((weekday) =>
              weakSchedule(`w${weekday}`, "Daniela Ortiz", weekday),
            ),
            weakSchedule("v1", "Valeria Peña", 2),
            weakSchedule("v2", "Valeria Peña", 3, "resolved"),
            weakSchedule("e1", "Emma Vargas", 4),
            weakSchedule("g1", "Gabriela Ríos", 5),
            inactiveClient("c1", "Carla Prueba"),
            inactiveClient("c2", "Rocío Vargas", "dismissed"),
          ],
        }),
      ),
    );
    renderAdmin("/");

    const section = await screen.findByRole("region", {
      name: "Recomendaciones",
    });
    const rows = await within(section).findAllByRole("listitem");
    expect(rows.map((row) => row.querySelector("p")?.textContent)).toEqual([
      "Revisa el horario de Daniela Ortiz",
      "Revisa el horario de Valeria Peña",
      "Revisa el horario de Emma Vargas",
    ]);
    expect(
      within(rows[0]!).getByText(
        "6 días de la semana: lunes, martes, miércoles, jueves, viernes y sábado",
      ),
    ).toBeVisible();
    expect(
      within(section).getByRole("link", { name: "Ver las 10" }),
    ).toHaveAttribute("href", "/informes");
    expect(screen.queryByText("Recalcular")).toBeNull();
  });

  it("discards every finding of a grouped row at once", async () => {
    const dismissed: string[] = [];
    server.use(
      http.get(apiUrl(recommendationsPath), () =>
        jsonResponse({
          month: "2026-11",
          recommendations: [
            weakSchedule("w1", "Daniela Ortiz", 1),
            weakSchedule("w2", "Daniela Ortiz", 2),
          ],
        }),
      ),
      http.post(apiUrl(`${recommendationsPath}/:id/dismiss`), ({ params }) => {
        dismissed.push(String(params.id));
        return jsonResponse(
          weakSchedule(String(params.id), "Daniela Ortiz", 1, "dismissed"),
        );
      }),
    );
    const { user } = renderAdmin("/");

    const section = await screen.findByRole("region", {
      name: "Recomendaciones",
    });
    await user.click(
      await within(section).findByRole("button", {
        name: "Descartar: Revisa el horario de Daniela Ortiz",
      }),
    );
    await waitFor(() => expect(dismissed.sort()).toEqual(["w1", "w2"]));
  });

  it("says how many of a grouped row it could not discard", async () => {
    server.use(
      http.get(apiUrl(recommendationsPath), () =>
        jsonResponse({
          month: "2026-11",
          recommendations: [
            weakSchedule("w1", "Daniela Ortiz", 1),
            weakSchedule("w2", "Daniela Ortiz", 2),
          ],
        }),
      ),
      http.post(apiUrl(`${recommendationsPath}/:id/dismiss`), ({ params }) =>
        params.id === "w2"
          ? new Response(null, { status: 500 })
          : jsonResponse(weakSchedule("w1", "Daniela Ortiz", 1, "dismissed")),
      ),
    );
    const { user } = renderAdmin("/");

    await user.click(
      await screen.findByRole("button", {
        name: "Descartar: Revisa el horario de Daniela Ortiz",
      }),
    );
    expect(
      await screen.findByText(
        "No pudimos descartar 1 de las 2 recomendaciones.",
      ),
    ).toBeVisible();
  });
});

describe("Inicio for the Coordinator", () => {
  useMockServer();
  beforeEach(() => server.use(...coordinatorHandlers()));

  it("shows Clientas instead of Dinero and only the rows she settles", async () => {
    server.use(contactAlertsCount(3));
    renderAdmin("/");

    const pending = await screen.findByRole("region", { name: "Por resolver" });
    expect(
      await within(pending).findByText("Clientas para contactar"),
    ).toBeVisible();
    expect(
      await screen.findByRole("region", { name: "Clientas" }),
    ).toBeVisible();
    expect(screen.queryByRole("region", { name: "Cobrado hoy" })).toBeNull();
    expect(screen.queryByText(/Bs/)).toBeNull();
    expect(
      within(pending)
        .getAllByRole("link")
        .map((link) => link.getAttribute("href")),
    ).toEqual(["/clientas/para-contactar"]);
    expect(screen.queryByRole("button", { name: /^Descartar/ })).toBeNull();
  });
});
