import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { Dimensions, StyleSheet } from "react-native";
import type { FreezeReviewDto } from "@pilates/api-contracts";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import { approvedFreeze, refusedFreeze, requestedFreeze } from "./freeze-fixtures";

jest.setTimeout(30_000);

const freeze = {
  id: "freeze-1",
  clientName: "Lucía Fernández",
  planName: "Trimestral 36 clases",
  startsOn: "2026-10-27",
  endsOn: "2026-11-03",
  reason: "Viaje de trabajo",
  state: "requested",
};

const profile = {
  id: "staff-1",
  name: "Paola Mendoza",
  email: "paola.mendoza@example.com",
  phone: null,
  role: "administrator",
  branches: [],
};

const cancelled = (bookingId: string, startsAt: string) => ({
  bookingId,
  startsAt,
  classTypeName: "Reformer Pilates",
  branchName: "Centro",
});

const openReview = async (
  review: FreezeReviewDto,
  entry: string,
  rowLabel = "Revisar la pausa de",
  role: "administrator" | "coordinator" = "administrator",
) => {
  const requested = review.state === "requested";
  const fetcher = routeFetcher({
    "/api/v1/staff-members/current": () => jsonResponse({ ...profile, role }),
    "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
    "/api/v1/administrator/payments/pending": () => jsonResponse([]),
    "/api/v1/administrator/freezes": () => jsonResponse(requested ? [review] : []),
    "/api/v1/administrator/freezes/decided": () => jsonResponse(requested ? [] : [review]),
    [`/api/v1/administrator/freezes/${review.id}`]: () => jsonResponse(review),
  });
  const screen = await render(<App runtime={createStaffRuntime(fetcher, role)} />);
  await waitFor(() => expect(screen.getByRole("button", { name: entry })).toBeOnTheScreen());
  await fireEvent.press(screen.getByRole("button", { name: entry }));
  const row = `${rowLabel} ${review.clientName}`;
  await waitFor(() => expect(screen.getByRole("button", { name: row })).toBeOnTheScreen());
  await fireEvent.press(screen.getByRole("button", { name: row }));
  await waitFor(() => expect(screen.getByLabelText("Revisar pausa")).toBeOnTheScreen());
  await waitFor(() => expect(screen.getByText(review.planName)).toBeOnTheScreen());
  return screen;
};

describe("freeze review", () => {
  afterEach(async () => {
    await cleanup();
    jest.restoreAllMocks();
    clearMobileQueryCache();
  });

  it("names a freeze that already started", async () => {
    const fetcher = routeFetcher({
      "/api/v1/staff-members/current": () => jsonResponse(profile),
      "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 1 }),
      "/api/v1/notifications": () =>
        jsonResponse({
          items: [
            {
              id: "n1",
              category: "booking_schedule",
              type: "freeze_requested",
              title: "Pausa",
              message: "Lucía pidió una pausa.",
              destinationType: "freeze",
              destinationId: freeze.id,
              createdAt: "2026-10-29T15:00:00.000Z",
              readAt: null,
            },
          ],
          hasMore: false,
          nextCursor: null,
        }),
      [`/api/v1/administrator/freezes/${freeze.id}`]: () => jsonResponse(freeze),
      [`POST /api/v1/administrator/freezes/${freeze.id}/decision`]: () =>
        jsonResponse(
          {
            code: "freeze_start_in_past",
            detail: "The freeze already started",
          },
          409,
        ),
    });
    const screen = await render(<App runtime={createStaffRuntime(fetcher, "administrator")} />);
    await waitFor(() => expect(screen.getByTestId("tab-profile")).toBeOnTheScreen());
    await fireEvent.press(screen.getByTestId("tab-profile"));
    await fireEvent.press(screen.getByRole("button", { name: /Notificaciones/ }));
    await waitFor(() => expect(screen.getByText("Lucía pidió una pausa.")).toBeOnTheScreen());
    await fireEvent.press(screen.getByText("Lucía pidió una pausa."));
    await waitFor(() => expect(screen.getByText("Lucía Fernández")).toBeOnTheScreen());
    // iPad walk: the scroller under the fixed band reaches the screen edge, so
    // the card's shadow is not clipped.
    let scroller = screen.getByTestId("freeze-review-card").parent;
    while (scroller && scroller.props.contentContainerStyle === undefined) {
      scroller = scroller.parent;
    }
    expect(StyleSheet.flatten(scroller?.props.style)).toMatchObject({ marginHorizontal: -16 });
    expect(StyleSheet.flatten(scroller?.props.contentContainerStyle)).toMatchObject({
      paddingHorizontal: 16,
    });
    // E9 A: what she asks for with the days counted, then the table.
    expect(screen.getByText("Pide pausar del mar 27 oct al mar 3 nov (8 días)")).toBeOnTheScreen();
    expect(screen.getByText("Viaje de trabajo")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Aprobar" }));
    await waitFor(() =>
      expect(
        screen.getByText("Ya empezó: recházala y dile que pida otra desde mañana."),
      ).toBeOnTheScreen(),
    );
  });

  // Audit V05-02: «No pudimos guardar la decisión.» and no reason.
  it("says that a payment is to regularize instead of offering to approve", async () => {
    const screen = await openReview(
      { ...requestedFreeze, paymentHeld: true },
      "Pausas, 1, Por revisar",
    );

    expect(
      screen.getByText("Hay un pago por regularizar. Resuélvelo antes de aprobar la pausa."),
    ).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Aprobar" })).toBeNull();
    expect(screen.getByRole("button", { name: "Rechazar con un motivo" })).toBeOnTheScreen();
  });

  // An 11" iPad opens it beside Pausas either way it is held, and the step fills the panel.
  it.each([
    { height: 834, name: "sideways", width: 1194 },
    { height: 1194, name: "upright", width: 834 },
  ])(
    "starts the refusing where its column does on an iPad held $name",
    async ({ height, width }) => {
      jest.spyOn(Dimensions, "get").mockReturnValue({ width, height, scale: 2, fontScale: 1 });
      const screen = await openReview(requestedFreeze, "Pausas, 1, Por revisar");
      await fireEvent.press(screen.getByRole("button", { name: "Rechazar con un motivo" }));
      await waitFor(() => expect(screen.getByText("Rechazar pausa")).toBeOnTheScreen());

      // A title in a column of its own starts to the right of «Motivo».
      const panel = within(screen.getByTestId("list-detail-detail"));
      expect(panel.getByTestId("back-bar-block")).toBeOnTheScreen();
      expect(panel.queryByTestId("back-bar-block-content")).toBeNull();
      expect(screen.getByRole("button", { name: "Volver a Revisar pausa" })).toBeOnTheScreen();
    },
  );

  it("tells the Coordinator who solves it", async () => {
    const screen = await openReview(
      { ...requestedFreeze, paymentHeld: true },
      "Pausas, 1, Por aprobar",
      undefined,
      "coordinator",
    );

    expect(
      await screen.findByText("Hay un pago por regularizar. Lo resuelve Administración."),
    ).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Aprobar" })).toBeNull();
  });

  // FIX-089's confirmation for a refusal is now E9 B's own step: see
  // refuse-freeze.spec.tsx.

  // Redesign round 2 (E-D09b, E-D09b4): someone else decided it meanwhile. The
  // review reloads, drops its buttons and says who decided and when, instead
  // of «Esta pausa ya fue decidida.».
  it.each([
    [
      "approved",
      { ...approvedFreeze, id: requestedFreeze.id, decidedByName: "Patricia Quispe" },
      ["Aprobada por Patricia el 8 nov"],
    ],
    [
      "refused",
      {
        ...refusedFreeze,
        id: requestedFreeze.id,
        decidedByName: "Patricia Quispe",
        refusalReason: "el viaje es después de que vence su plan.",
      },
      ["Rechazada por Patricia el 7 nov", "Motivo: el viaje es después de que vence su plan."],
    ],
  ] as const)(
    "says who already %s it when the decision comes too late",
    async (_state, decided, lines) => {
      let current: FreezeReviewDto = requestedFreeze;
      const fetcher = routeFetcher({
        "/api/v1/staff-members/current": () => jsonResponse(profile),
        "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
        "/api/v1/administrator/payments/pending": () => jsonResponse([]),
        "/api/v1/administrator/freezes": () => jsonResponse([requestedFreeze]),
        "/api/v1/administrator/freezes/decided": () => jsonResponse([]),
        [`/api/v1/administrator/freezes/${requestedFreeze.id}`]: () => jsonResponse(current),
        [`POST /api/v1/administrator/freezes/${requestedFreeze.id}/decision`]: () => {
          current = decided;
          return jsonResponse({ code: "freeze_already_decided" }, 409);
        },
      });
      const screen = await render(<App runtime={createStaffRuntime(fetcher, "administrator")} />);
      await fireEvent.press(
        await screen.findByRole("button", { name: "Pausas, 1, Por revisar" }, { timeout: 10_000 }),
      );
      await fireEvent.press(
        await screen.findByRole("button", { name: "Revisar la pausa de Lucía Fernández" }),
      );
      await fireEvent.press(await screen.findByRole("button", { name: "Aprobar" }));

      for (const line of lines) expect(await screen.findByText(line)).toBeOnTheScreen();
      expect(screen.queryByText("Esta pausa ya fue decidida.")).toBeNull();
      // Audit 2-41: the notice says why, so the card does not repeat it.
      expect(screen.queryByText("Motivo del rechazo")).toBeNull();
      expect(screen.queryByRole("button", { name: "Aprobar" })).toBeNull();
      expect(screen.queryByRole("button", { name: "Rechazar con un motivo" })).toBeNull();
    },
  );

  // Errors are red (§7b, E-D09b2, E-D09b3).
  it("says a refused decision in Destructivo", async () => {
    const fetcher = routeFetcher({
      "/api/v1/staff-members/current": () => jsonResponse(profile),
      "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
      "/api/v1/administrator/payments/pending": () => jsonResponse([]),
      "/api/v1/administrator/freezes": () => jsonResponse([requestedFreeze]),
      "/api/v1/administrator/freezes/decided": () => jsonResponse([]),
      [`/api/v1/administrator/freezes/${requestedFreeze.id}`]: () => jsonResponse(requestedFreeze),
      [`POST /api/v1/administrator/freezes/${requestedFreeze.id}/decision`]: () =>
        jsonResponse({ code: "freeze_access_denied" }, 403),
    });
    const screen = await render(<App runtime={createStaffRuntime(fetcher, "administrator")} />);
    await fireEvent.press(
      await screen.findByRole("button", { name: "Pausas, 1, Por revisar" }, { timeout: 10_000 }),
    );
    await fireEvent.press(
      await screen.findByRole("button", { name: "Revisar la pausa de Lucía Fernández" }),
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Aprobar" }));

    expect(await screen.findByText("No puedes decidir una pausa.")).toHaveStyle({
      color: "#A04640",
    });
  });

  it("shows the dates, the days and where the plan end moves on their own rows", async () => {
    const screen = await openReview(requestedFreeze, "Pausas, 1, Por revisar");

    // Walkthrough finding 52 and E9 A: the days with the dates, and where the
    // plan end would move as its own table row, its value free to wrap.
    expect(screen.getByText("Pide pausar del lun 9 al dom 15 nov (7 días)")).toBeOnTheScreen();
    expect(screen.getByLabelText("Vencería: vie 12 feb (antes vie 5 feb)")).toBeOnTheScreen();
    const end = screen.getByText("vie 12 feb (antes vie 5 feb)");
    expect(StyleSheet.flatten(end.props.style)).toMatchObject({ flexShrink: 1 });
    expect(screen.getByRole("button", { name: "Aprobar" })).toBeOnTheScreen();
    // E-D09, E-D09d (owner decision 10): refusing is the outline in Destructivo.
    expect(screen.getByRole("button", { name: "Rechazar con un motivo" })).toHaveStyle({
      borderColor: "#A04640",
    });
  });

  // Follow-up 348 (E-D09d, E-D09dT): what else the approval moves and cancels.
  it.each([390, 1024])("says the next plan moves and a booking goes, at %i pt", async (width) => {
    jest.spyOn(Dimensions, "get").mockReturnValue({ width, height: 1000, scale: 2, fontScale: 1 });
    const screen = await openReview(
      {
        ...requestedFreeze,
        nextPlanStartsOn: "2027-02-06",
        nextPlanStartsOnAfter: "2027-02-13",
        cancelledBookings: [cancelled("booking-1", "2027-02-10T22:00:00.000Z")],
      },
      "Pausas, 1, Por revisar",
    );

    const data = within(screen.getByTestId("freeze-review-data"));
    // The rows, not the figures inside them that carry words of their own.
    const rows = data.getAllByLabelText(/./).filter((row) => row.type === "View");
    expect(rows.map((row) => row.props.accessibilityLabel)).toEqual([
      "Plan: Trimestral 36 clases",
      "Vencería: vie 12 feb (antes vie 5 feb)",
      "Su próximo plan empieza el sáb 13 feb. Antes, el sáb 6 feb",
      "Se cancela 1 reserva. mié 10 feb · 18:00 · vuelve a su plan",
      "Motivo: Viaje de trabajo",
    ]);
  });

  it("lists every booking the approval cancels, without a next plan (E-D09e)", async () => {
    const screen = await openReview(
      {
        ...requestedFreeze,
        cancelledBookings: [
          cancelled("booking-1", "2026-11-11T22:00:00.000Z"),
          cancelled("booking-2", "2026-11-13T22:00:00.000Z"),
        ],
      },
      "Pausas, 1, Por revisar",
    );

    expect(screen.getByText("Se cancelan 2 reservas")).toBeOnTheScreen();
    expect(screen.getByText("mié 11 nov · 18:00 · vuelve a su plan")).toBeOnTheScreen();
    expect(screen.getByText("vie 13 nov · 18:00 · vuelve a su plan")).toBeOnTheScreen();
    expect(screen.queryByText(/próximo plan/)).toBeNull();
  });

  it("keeps where the next plan went once approved, with no empty rows (E-D10c)", async () => {
    const screen = await openReview(
      {
        ...approvedFreeze,
        nextPlanStartsOn: "2027-01-11",
        nextPlanStartsOnAfter: "2027-01-16",
        cancelledBookings: [],
      },
      "Pausas, Al día",
      "Ver la pausa de",
    );

    expect(screen.getByText("Su próximo plan empieza el sáb 16 ene")).toBeOnTheScreen();
    expect(screen.getByText("Antes, el lun 11 ene")).toBeOnTheScreen();
    expect(screen.queryByText(/reserva/)).toBeNull();
  });

  it("names who approved it and the new plan end", async () => {
    const screen = await openReview(approvedFreeze, "Pausas, Al día", "Ver la pausa de");

    expect(
      screen.getByText("Aprobada por Paola Mendoza el dom 8 nov a las 10:15"),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText("Vence: vie 15 ene (antes dom 10 ene)")).toBeOnTheScreen();
    expect(screen.getByText("Pidió pausar del lun 30 nov al vie 4 dic (5 días)")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Aprobar" })).toBeNull();
    expect(screen.queryByText("Esta solicitud ya fue decidida.")).toBeNull();
  });

  it("names who refused it and keeps the plan end", async () => {
    const screen = await openReview(refusedFreeze, "Pausas, Al día", "Ver la pausa de");

    expect(
      screen.getByText("Rechazada por Paola Mendoza el sáb 7 nov a las 18:40"),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText("Vence: lun 1 mar")).toBeOnTheScreen();
  });

  // FIX-091 stores the refusal reason (PR #348); E9 shows it on a refused freeze.
  it("shows the stored refusal reason of a refused freeze", async () => {
    const screen = await openReview(
      { ...refusedFreeze, refusalReason: "Faltan días de aviso" },
      "Pausas, Al día",
      "Ver la pausa de",
    );

    expect(screen.getByLabelText("Motivo del rechazo: Faltan días de aviso")).toBeOnTheScreen();
  });

  it("leaves the refusal reason row out when none was given", async () => {
    const screen = await openReview(refusedFreeze, "Pausas, Al día", "Ver la pausa de");

    expect(screen.queryByText("Motivo del rechazo")).toBeNull();
  });

  it("leaves out the plan end when an older API does not send it", async () => {
    const { planEndsOn: _before, planEndsOnAfter: _after, ...older } = requestedFreeze;
    const screen = await openReview(older, "Pausas, 1, Por revisar");

    expect(screen.getByText("Pide pausar del lun 9 al dom 15 nov (7 días)")).toBeOnTheScreen();
    expect(screen.queryByText(/vence/i)).toBeNull();
  });
});
