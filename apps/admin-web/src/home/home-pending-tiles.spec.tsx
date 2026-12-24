import { screen, within } from "@testing-library/react";
import { http } from "msw";
import { firstClassPath } from "../test/first-class-fixtures";
import { contactAlertsCount } from "../test/home-fixtures";
import { freezesPath } from "../test/home-handlers";
import {
  apiUrl,
  jsonResponse,
  problemResponse,
  server,
  useMockServer,
} from "../test/msw";
import { pendingBadgeHandler } from "../test/payment-fixtures";
import { renderAdmin } from "../test/render-admin";
import { signedInHandlers } from "../test/session-handlers";
import { daniela, staffPay, staffPayPath } from "../test/staff-pay-fixtures";

const freeze = {
  id: "freeze-1",
  clientName: "Valeria Quiroga",
  planName: "Paquete de 12 clases",
  startsOn: "2026-11-10",
  endsOn: "2026-11-24",
  reason: "Viaje",
  state: "requested",
};

describe("Inicio › Por resolver", () => {
  useMockServer();
  beforeEach(() => server.use(...signedInHandlers()));

  // 6-01: a month still running is not hers to pay yet; a late one is.
  it("counts the people Sueldos says are to be paid, each one once", async () => {
    server.use(
      http.get(apiUrl(staffPayPath), () =>
        jsonResponse(
          staffPay([
            daniela,
            {
              ...daniela,
              statement: { ...daniela.statement, id: "daniela-2" },
            },
            {
              ...daniela,
              statement: {
                ...daniela.statement,
                id: "rita",
                staffMemberId: "rita",
              },
              standing: "later",
            },
          ]),
        ),
      ),
    );
    renderAdmin("/");

    const pending = await screen.findByRole("region", { name: "Por resolver" });
    expect(await within(pending).findByRole("link")).toHaveTextContent(
      /^1 Sueldo por aprobar/,
    );
  });

  // 3-A11-01: the three lists of «Para contactar», as the menu counts them.
  it("counts everybody on Para contactar, not only the follow-up", async () => {
    server.use(
      contactAlertsCount(1),
      http.get(apiUrl(firstClassPath), () =>
        jsonResponse({
          missed: [],
          came: [],
          month: { came: 0, bought: 0, withoutPlan: 0 },
          totalItems: 2,
        }),
      ),
    );
    renderAdmin("/");

    const pending = await screen.findByRole("region", { name: "Por resolver" });
    expect(await within(pending).findByRole("link")).toHaveTextContent(
      /^3 Clientas para contactar/,
    );
  });

  // 6-09: what could not be read may be waiting.
  it("says it could not read what waits instead of «Todo al día», and tries again", async () => {
    let fails = true;
    server.use(
      http.get(apiUrl(freezesPath), () =>
        fails
          ? problemResponse(500, "unexpected_error")
          : jsonResponse([freeze]),
      ),
    );
    const { user } = renderAdmin("/");

    const pending = await screen.findByRole("region", { name: "Por resolver" });
    expect(within(pending).getByRole("alert")).toHaveTextContent(
      "No pudimos cargar todo lo que espera tu respuesta.",
    );
    expect(within(pending).queryByText(/Todo al día/)).toBeNull();

    fails = false;
    await user.click(
      within(pending).getByRole("button", { name: "Reintentar" }),
    );
    expect(await screen.findByText("Pausa por decidir")).toBeVisible();
    expect(screen.queryByText(/^No pudimos cargar todo/)).toBeNull();
  });

  it("keeps the tiles it could read beside the failure", async () => {
    server.use(
      pendingBadgeHandler(2),
      http.get(apiUrl(freezesPath), () =>
        problemResponse(500, "unexpected_error"),
      ),
    );
    renderAdmin("/");

    const pending = await screen.findByRole("region", { name: "Por resolver" });
    expect(within(pending).getByText("Pagos por revisar")).toBeVisible();
    expect(within(pending).getByRole("alert")).toBeVisible();
  });
});
