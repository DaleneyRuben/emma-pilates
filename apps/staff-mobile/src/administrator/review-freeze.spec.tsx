import { cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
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

const openReview = async (
  review: FreezeReviewDto,
  entry: string,
  rowLabel = "Revisar congelamiento de",
) => {
  const requested = review.state === "requested";
  const fetcher = routeFetcher({
    "/api/v1/staff-members/current": () => jsonResponse(profile),
    "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
    "/api/v1/administrator/payments/pending": () => jsonResponse([]),
    "/api/v1/administrator/freezes": () => jsonResponse(requested ? [review] : []),
    "/api/v1/administrator/freezes/decided": () => jsonResponse(requested ? [] : [review]),
    [`/api/v1/administrator/freezes/${review.id}`]: () => jsonResponse(review),
  });
  const screen = await render(<App runtime={createStaffRuntime(fetcher, "administrator")} />);
  await waitFor(() => expect(screen.getByRole("button", { name: entry })).toBeOnTheScreen());
  await fireEvent.press(screen.getByRole("button", { name: entry }));
  const row = `${rowLabel} ${review.clientName}`;
  await waitFor(() => expect(screen.getByRole("button", { name: row })).toBeOnTheScreen());
  await fireEvent.press(screen.getByRole("button", { name: row }));
  await waitFor(() => expect(screen.getByLabelText("Revisar congelamiento")).toBeOnTheScreen());
  await waitFor(() => expect(screen.getByText(review.planName)).toBeOnTheScreen());
  return screen;
};

describe("freeze review", () => {
  afterEach(async () => {
    await cleanup();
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
              title: "Congelamiento",
              message: "Lucía pidió un congelamiento.",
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
    await waitFor(() =>
      expect(screen.getByText("Lucía pidió un congelamiento.")).toBeOnTheScreen(),
    );
    await fireEvent.press(screen.getByText("Lucía pidió un congelamiento."));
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
    expect(
      screen.getByText("Pide congelar del mar 27 oct al mar 3 nov (8 días)"),
    ).toBeOnTheScreen();
    expect(screen.getByText("Viaje de trabajo")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Aprobar" }));
    await waitFor(() =>
      expect(screen.getByText("Ya empezó: recházalo y pide uno desde mañana.")).toBeOnTheScreen(),
    );
  });

  // FIX-089's confirmation for a refusal is now E9 B's own step: see
  // refuse-freeze.spec.tsx.

  // Redesign round 2 (E-D09b, E-D09b4): someone else decided it meanwhile. The
  // review reloads, drops its buttons and says who decided and when, instead
  // of «Este congelamiento ya fue decidido.».
  it.each([
    [
      "approved",
      { ...approvedFreeze, id: requestedFreeze.id, decidedByName: "Patricia Quispe" },
      ["Aprobado por Patricia el 8 nov"],
    ],
    [
      "refused",
      {
        ...refusedFreeze,
        id: requestedFreeze.id,
        decidedByName: "Patricia Quispe",
        refusalReason: "el viaje es después de que vence su plan.",
      },
      ["Rechazado por Patricia el 7 nov", "Motivo: el viaje es después de que vence su plan."],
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
        await screen.findByRole(
          "button",
          { name: "Congelamientos, 1, Por revisar" },
          { timeout: 10_000 },
        ),
      );
      await fireEvent.press(
        await screen.findByRole("button", { name: "Revisar congelamiento de Lucía Fernández" }),
      );
      await fireEvent.press(await screen.findByRole("button", { name: "Aprobar" }));

      for (const line of lines) expect(await screen.findByText(line)).toBeOnTheScreen();
      expect(screen.queryByText("Este congelamiento ya fue decidido.")).toBeNull();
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
      await screen.findByRole(
        "button",
        { name: "Congelamientos, 1, Por revisar" },
        { timeout: 10_000 },
      ),
    );
    await fireEvent.press(
      await screen.findByRole("button", { name: "Revisar congelamiento de Lucía Fernández" }),
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Aprobar" }));

    expect(await screen.findByText("No puedes decidir un congelamiento.")).toHaveStyle({
      color: "#A04640",
    });
  });

  it("shows the dates, the days and where the plan end moves on their own rows", async () => {
    const screen = await openReview(requestedFreeze, "Congelamientos, 1, Por revisar");

    // Walkthrough finding 52 and E9 A: the days with the dates, and where the
    // plan end would move as its own table row, its value free to wrap.
    expect(screen.getByText("Pide congelar del lun 9 al dom 15 nov (7 días)")).toBeOnTheScreen();
    expect(screen.getByLabelText("Vencería: vie 12 feb (antes vie 5 feb)")).toBeOnTheScreen();
    const end = screen.getByText("vie 12 feb (antes vie 5 feb)");
    expect(StyleSheet.flatten(end.props.style)).toMatchObject({ flexShrink: 1 });
    expect(screen.getByRole("button", { name: "Aprobar" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Rechazar con un motivo" })).toBeOnTheScreen();
  });

  it("names who approved it and the new plan end", async () => {
    const screen = await openReview(
      approvedFreeze,
      "Congelamientos, 0, Al día",
      "Ver congelamiento de",
    );

    expect(
      screen.getByText("Aprobada por Paola Mendoza el dom 8 nov a las 10:15"),
    ).toBeOnTheScreen();
    // E-D10 (344u): the decision shares the line of the facts over it.
    expect(screen.getByTestId("review-freeze-decision")).toHaveStyle({
      borderTopWidth: 0,
      marginTop: -10,
    });
    expect(screen.getByLabelText("Vence: vie 15 ene (antes dom 10 ene)")).toBeOnTheScreen();
    expect(
      screen.getByText("Pidió congelar del lun 30 nov al vie 4 dic (5 días)"),
    ).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Aprobar" })).toBeNull();
    expect(screen.queryByText("Esta solicitud ya fue decidida.")).toBeNull();
  });

  it("names who refused it and keeps the plan end", async () => {
    const screen = await openReview(
      refusedFreeze,
      "Congelamientos, 0, Al día",
      "Ver congelamiento de",
    );

    expect(
      screen.getByText("Rechazada por Paola Mendoza el sáb 7 nov a las 18:40"),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText("Vence: lun 1 mar")).toBeOnTheScreen();
  });

  // FIX-091 stores the refusal reason (PR #348); E9 shows it on a refused freeze.
  it("shows the stored refusal reason of a refused freeze", async () => {
    const screen = await openReview(
      { ...refusedFreeze, refusalReason: "Faltan días de aviso" },
      "Congelamientos, 0, Al día",
      "Ver congelamiento de",
    );

    expect(screen.getByLabelText("Motivo del rechazo: Faltan días de aviso")).toBeOnTheScreen();
  });

  it("leaves the refusal reason row out when none was given", async () => {
    const screen = await openReview(
      refusedFreeze,
      "Congelamientos, 0, Al día",
      "Ver congelamiento de",
    );

    expect(screen.queryByText("Motivo del rechazo")).toBeNull();
  });

  it("leaves out the plan end when an older API does not send it", async () => {
    const { planEndsOn: _before, planEndsOnAfter: _after, ...older } = requestedFreeze;
    const screen = await openReview(older, "Congelamientos, 1, Por revisar");

    expect(screen.getByText("Pide congelar del lun 9 al dom 15 nov (7 días)")).toBeOnTheScreen();
    expect(screen.queryByText(/vence/i)).toBeNull();
  });
});
