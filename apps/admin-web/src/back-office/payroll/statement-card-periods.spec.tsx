import { screen, within } from "@testing-library/react";
import { http } from "msw";
import { apiUrl, jsonResponse, server, useMockServer } from "../../test/msw";
import { emma, rita } from "../../test/people-fixtures";
import { payrollStaffHandler } from "../../test/payroll-fixtures";
import { renderAdmin } from "../../test/render-admin";
import { signedInHandlers } from "../../test/session-handlers";

const classes = (count: number) =>
  Array.from({ length: count }, () => ({
    kind: "class",
    detail: "mar 8 dic · 10:45 · Achumani · Reformer · 2 clientas",
    amountCentavos: 6_500,
  }));

const statement = (
  staffMember: { id: string; name: string },
  periodStart: string,
  periodEnd: string,
  lines: { kind: string; detail: string; amountCentavos: number }[],
) => ({
  id: `statement-${staffMember.id}`,
  staffMemberId: staffMember.id,
  staffMemberName: staffMember.name,
  month: "2026-12-01",
  periodStart,
  periodEnd,
  approvableOn: periodEnd,
  state: "draft",
  totalCentavos: lines.reduce((sum, line) => sum + line.amountCentavos, 0),
  salaryPaymentId: null,
  lines,
});

const statementsPath = "/api/v1/administrator/pay-statements";

// AFT-027 (follow-up 339, RW-sueldos-periodo-falta-asistencia): «Otro
// período» shows each Trainer's period, and a quincena held by a missing
// Attendance says so instead of offering «Aprobar» (Option A).
describe("Sueldos › otro período by each Trainer's period", () => {
  useMockServer();
  beforeEach(() => {
    server.use(...signedInHandlers(), payrollStaffHandler());
    server.use(
      http.get(apiUrl(statementsPath), () =>
        jsonResponse([
          statement(
            { id: emma.id, name: "Daniela Ortiz" },
            "2026-12-07",
            "2026-12-14",
            classes(10),
          ),
          statement(
            { id: rita.id, name: "Andrea Suárez" },
            "2026-12-01",
            "2026-12-16",
            [
              ...classes(19),
              {
                kind: "attendance_pending",
                detail:
                  "mar 15 dic · 19:00 · Achumani · Reformer · Falta tomar asistencia",
                amountCentavos: 0,
              },
            ],
          ),
        ]),
      ),
    );
  });

  it("names a week and its pay period, and approves it", async () => {
    renderAdmin(
      "/dinero/sueldos?month=2026-12&period=range&from=2026-12-01&to=2026-12-16",
    );

    const card = await screen.findByRole("article", { name: "Daniela Ortiz" });
    expect(
      await within(card).findByText(
        "Instructora · Semana del lun 7 al dom 13 dic",
      ),
    ).toBeInTheDocument();
    const period = within(card).getByText("Período de pago").parentElement!;
    expect(within(period).getByText("Semanal")).toBeInTheDocument();
    expect(
      within(card).getByRole("button", { name: "Aprobar Bs 650" }),
    ).toBeInTheDocument();
  });

  it("holds a quincena until its Attendance is saved", async () => {
    renderAdmin(
      "/dinero/sueldos?month=2026-12&period=range&from=2026-12-01&to=2026-12-16",
    );

    const card = await screen.findByRole("article", { name: "Andrea Suárez" });
    expect(
      await within(card).findByText("Instructora · Quincena del 1 al 15 dic"),
    ).toBeInTheDocument();
    const period = within(card).getByText("Período de pago").parentElement!;
    expect(within(period).getByText("Quincenal")).toBeInTheDocument();
    expect(
      within(card).getByRole("button", { name: "Ver las 19 líneas" }),
    ).toBeInTheDocument();
    expect(
      within(card).queryByRole("button", { name: /^Aprobar/ }),
    ).not.toBeInTheDocument();
    expect(
      within(card)
        .getByText(
          "Falta guardar la asistencia de Reformer del mar 15 dic, 19:00: se aprueba cuando se guarde.",
        )
        .closest("[data-notice]"),
    ).toHaveAttribute("data-icon", "clock");
  });

  // 3-A6-02: the API always refuses a period with an Attendance in review, so
  // the card says so before a transfer is made and its receipt uploaded.
  it("holds a period with an Attendance in review and offers no approval", async () => {
    server.use(
      http.get(apiUrl("/api/v1/administrator/pay-statements"), () =>
        jsonResponse([
          statement(
            { id: rita.id, name: "Andrea Suárez" },
            "2026-12-01",
            "2026-12-16",
            [
              ...classes(19),
              {
                kind: "attendance_in_review",
                detail:
                  "mar 15 dic · 19:00 · Achumani · Reformer · En revisión",
                amountCentavos: 0,
              },
            ],
          ),
        ]),
      ),
    );
    renderAdmin(
      "/dinero/sueldos?month=2026-12&period=range&from=2026-12-01&to=2026-12-16",
    );

    const card = await screen.findByRole("article", { name: "Andrea Suárez" });
    expect(
      within(card)
        .getByText(
          "Resuelve las asistencias en revisión antes de pagar este sueldo.",
        )
        .closest("[data-notice]"),
    ).toHaveAttribute("data-icon", "clock");
    expect(
      within(card).queryByRole("button", { name: /^Aprobar/ }),
    ).not.toBeInTheDocument();
    expect(within(card).queryByText(/^Otros/)).not.toBeInTheDocument();
  });

  // 3-A6-05: the week goes on to the 20th; the chosen range does not.
  it("names the range's own last day when a period goes past it", async () => {
    server.use(
      http.get(apiUrl(statementsPath), () =>
        jsonResponse([
          {
            ...statement(
              { id: emma.id, name: "Daniela Ortiz" },
              "2026-12-14",
              "2026-12-21",
              classes(2),
            ),
            approvableOn: "2999-12-21",
          },
        ]),
      ),
    );
    renderAdmin(
      "/dinero/sueldos?month=2026-12&period=range&from=2026-12-01&to=2026-12-16",
    );
    expect(
      await screen.findByText(
        "El rango llega hasta el 16 de diciembre: se aprueba desde el 21 de diciembre.",
      ),
    ).toBeInTheDocument();
  });
});
