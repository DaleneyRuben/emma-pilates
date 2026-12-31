import type { FreezeReviewDto } from "@pilates/api-contracts";
import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { compactCard } from "../../test/compact-card";
import { freezesPath } from "../../test/home-handlers";
import {
  apiUrl,
  jsonResponse,
  problemResponse,
  server,
  useMockServer,
} from "../../test/msw";
import { renderAdmin } from "../../test/render-admin";
import {
  coordinatorHandlers,
  signedInHandlers,
} from "../../test/session-handlers";

const valeria: FreezeReviewDto = {
  id: "freeze-1",
  clientName: "Valeria Quiroga",
  clientPhoto: null,
  planName: "Trimestral 24 clases",
  remainingClassAllowance: 18,
  startsOn: "2026-11-21",
  endsOn: "2026-11-24",
  reason: "Viaje",
  state: "requested",
  planEndsOn: "2027-02-08",
  planEndsOnAfter: "2027-02-12",
  decidedAt: null,
  decidedByName: null,
};
const daniela: FreezeReviewDto = {
  ...valeria,
  id: "freeze-2",
  clientName: "Daniela Rojas",
  startsOn: "2026-12-01",
  endsOn: "2026-12-03",
  planEndsOn: "2027-02-08",
  planEndsOnAfter: "2027-02-11",
};

const rowOf = async (name: string) =>
  (await screen.findByText(name)).closest("tr") as HTMLElement;

// FIX-091 (W16 A + B): each pending request says what it asks and what the
// Plan would end on; the panel it opens holds the context
// and the decision.
describe("Pausas por decidir", () => {
  useMockServer();
  const decisions: unknown[] = [];
  beforeEach(() => {
    decisions.length = 0;
    server.use(...signedInHandlers());
    server.use(
      http.get(apiUrl(freezesPath), () => jsonResponse([valeria, daniela])),
      http.post(
        apiUrl(`${freezesPath}/freeze-1/decision`),
        async ({ request }) => {
          const body = (await request.json()) as { decision: string };
          decisions.push(body);
          return jsonResponse({ ...valeria, state: body.decision });
        },
      ),
    );
  });

  it("lists what each one asks, its days, and the new end in one row", async () => {
    renderAdmin("/clientas/congelamientos");

    const row = await rowOf("Valeria Quiroga");
    const views = screen.getByRole("group", { name: "Pausas" });
    expect(
      within(views).getByRole("button", { name: "Por decidir · 2" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      within(views).getByRole("button", { name: "Decididas" }),
    ).toHaveAttribute("aria-pressed", "false");
    expect(compactCard(row).detail).toBe(
      "Trimestral 24 clasessáb 21 al mar 24 nov · 4 díasVencería vie 12 feb",
    );
    expect(
      within(row).queryByRole("button", { name: "Aprobar" }),
    ).not.toBeInTheDocument();
  });

  // Audit V05-02: «No pudimos guardar la decisión.» and no reason.
  it.each([
    [
      "administrator",
      signedInHandlers,
      "Hay un pago por regularizar. Resuélvelo antes de aprobar la pausa.",
    ],
    [
      "coordinator",
      coordinatorHandlers,
      "Hay un pago por regularizar. Lo resuelve Administración.",
    ],
  ] as const)(
    "says that a payment is to regularize instead of offering to approve (%s)",
    async (_role, handlers, line) => {
      server.use(...handlers());
      server.use(
        http.get(apiUrl(freezesPath), () =>
          jsonResponse([{ ...valeria, paymentHeld: true }]),
        ),
      );
      const { user } = renderAdmin("/clientas/congelamientos");
      const row = await rowOf("Valeria Quiroga");
      await user.click(
        within(row).getByRole("button", { name: "Valeria Quiroga" }),
      );

      const panel = await screen.findByRole("region", {
        name: "Valeria Quiroga · pausa",
      });
      expect(within(panel).getByText(line)).toBeVisible();
      expect(
        within(panel).queryByRole("button", { name: "Aprobar" }),
      ).toBeNull();
      expect(
        within(panel).getByRole("button", { name: "Rechazar" }),
      ).toBeVisible();
    },
  );

  // Put to regularize while the list was open.
  it("reads it again when approving is refused", async () => {
    let held = false;
    server.use(
      http.get(apiUrl(freezesPath), () =>
        jsonResponse([{ ...valeria, paymentHeld: held }]),
      ),
      http.post(apiUrl(`${freezesPath}/freeze-1/decision`), () => {
        held = true;
        return problemResponse(409, "freeze_not_allowed");
      }),
    );
    const { user } = renderAdmin("/clientas/congelamientos");
    const row = await rowOf("Valeria Quiroga");
    await user.click(
      within(row).getByRole("button", { name: "Valeria Quiroga" }),
    );
    await user.click(await screen.findByRole("button", { name: "Aprobar" }));

    expect(
      await screen.findByText(/^Hay un pago por regularizar\. Resuélvelo/),
    ).toBeVisible();
    expect(screen.queryByText(/No pudimos guardar la decisión/)).toBeNull();
  });

  it("opens the request with its context and approves it", async () => {
    const { user } = renderAdmin("/clientas/congelamientos");
    const row = await rowOf("Valeria Quiroga");
    await user.click(
      within(row).getByRole("button", { name: "Valeria Quiroga" }),
    );

    const panel = await screen.findByRole("region", {
      name: "Valeria Quiroga · pausa",
    });
    const value = (label: string) =>
      within(panel).getByText(label).nextElementSibling?.textContent;
    expect(value("Pide")).toBe("sáb 21 al mar 24 nov (4 días)");
    expect(value("Plan")).toBe("Trimestral 24 clases · 18 restantes");
    expect(value("Vencería")).toBe("vie 12 feb (antes lun 8 feb)");
    expect(value("Motivo")).toBe("Viaje");

    await user.click(within(panel).getByRole("button", { name: "Aprobar" }));
    await waitFor(() => expect(decisions).toEqual([{ decision: "approved" }]));
    expect(await screen.findByText("Pausa aprobada")).toBeInTheDocument();
    await waitFor(() =>
      expect(
        screen.queryByRole("region", {
          name: "Valeria Quiroga · pausa",
        }),
      ).not.toBeInTheDocument(),
    );
  });

  it("asks before refusing from the panel and sends nothing until confirmed", async () => {
    const { user } = renderAdmin("/clientas/congelamientos");
    const row = await rowOf("Valeria Quiroga");
    await user.click(
      within(row).getByRole("button", { name: "Valeria Quiroga" }),
    );
    const panel = await screen.findByRole("region", {
      name: "Valeria Quiroga · pausa",
    });

    await user.click(within(panel).getByRole("button", { name: "Rechazar" }));
    const confirm = await screen.findByRole("alertdialog", {
      name: "¿Rechazar la pausa de Valeria Quiroga?",
    });
    expect(decisions).toEqual([]);
    await user.click(
      within(confirm).getByRole("button", { name: "Sí, rechazar" }),
    );
    await waitFor(() => expect(decisions).toEqual([{ decision: "refused" }]));
    expect(await screen.findByText("Pausa rechazada")).toBeInTheDocument();
  });

  it("says where her next plan goes and each booking it cancels", async () => {
    server.use(
      http.get(apiUrl(freezesPath), () =>
        jsonResponse([
          {
            ...valeria,
            nextPlanStartsOn: "2027-02-09",
            nextPlanStartsOnAfter: "2027-02-13",
            cancelledBookings: [
              {
                bookingId: "booking-1",
                startsAt: "2026-11-21T22:00:00.000Z",
                classTypeName: "Reformer",
                branchName: "Centro",
              },
              {
                bookingId: "booking-2",
                startsAt: "2027-02-10T22:00:00.000Z",
                classTypeName: "Reformer",
                branchName: "Centro",
              },
            ],
          },
        ]),
      ),
    );
    const { user } = renderAdmin("/clientas/congelamientos");
    const row = await rowOf("Valeria Quiroga");
    await user.click(
      within(row).getByRole("button", { name: "Valeria Quiroga" }),
    );
    const panel = await screen.findByRole("region", {
      name: "Valeria Quiroga · pausa",
    });

    expect(
      within(panel).getByText("Su próximo plan empieza el sáb 13 feb"),
    ).toBeVisible();
    expect(within(panel).getByText("Antes, el mar 9 feb")).toBeVisible();
    expect(within(panel).getByText("Se cancelan 2 reservas")).toBeVisible();
    expect(
      within(panel).getByText("sáb 21 nov · 18:00 · vuelve a su plan"),
    ).toBeVisible();
    expect(
      within(panel).getByText("mié 10 feb · 18:00 · vuelve a su plan"),
    ).toBeVisible();
  });

  it.each([
    [
      "freeze_start_in_past",
      undefined,
      "La pausa ya empezó. Recházala y dile que pida otra desde mañana.",
    ],
    ["freeze_already_decided", undefined, "Esta pausa ya fue decidida."],
    [
      "freeze_next_plan_paused",
      "Su próximo plan ya tiene una pausa. Por eso no se puede aprobar esta.",
      "Su próximo plan ya tiene una pausa. Por eso no se puede aprobar esta.",
    ],
  ])("says why it cannot be approved: %s", async (code, detail, text) => {
    server.use(
      http.post(apiUrl(`${freezesPath}/freeze-1/decision`), () =>
        problemResponse(409, code, { detail }),
      ),
    );
    const { user } = renderAdmin("/clientas/congelamientos");
    const row = await rowOf("Valeria Quiroga");
    await user.click(
      within(row).getByRole("button", { name: "Valeria Quiroga" }),
    );
    await user.click(await screen.findByRole("button", { name: "Aprobar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(text);
  });
});
