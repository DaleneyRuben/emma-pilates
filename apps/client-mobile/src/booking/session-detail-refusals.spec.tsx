import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache, formatStartTime } from "@pilates/mobile-core";

import { formatCivilDate } from "../home/home-format";
import { jsonResponse } from "../test-support";
import { expectNeutralReason, expectNoCancelRow } from "./blocked-footer-test-support";
import { detail, openDetail, startsAt } from "./session-detail-test-support";

jest.setTimeout(20_000);

const refuse = (code: string, detailText?: string) => () =>
  jsonResponse({ code, status: 409, title: "Conflict", detail: detailText }, 409);

async function bookRefused(routes: Parameters<typeof openDetail>[0]) {
  const { screen } = await openDetail(routes);
  await fireEvent.press(screen.getByRole("button", { name: "Reservar esta clase" }));
  return screen;
}

// Follow-up 337h (Option A, C04k2–C04k8): a refusal a retry cannot fix says its
// reason once, in a neutral line, with at most one outlined next step and no
// Reservar; only a failure a retry fixes stays red over an enabled Reservar (C04k).
describe("Client Session detail after a refused Booking", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("names the day her plan starts, with nothing to tap (C04k2)", async () => {
    const screen = await bookRefused({
      "POST /api/v1/sessions/session-1/bookings": refuse(
        "booking_before_start_date",
        "Booking is not allowed before the subscription start date: 2026-12-07",
      ),
    });

    const reason = `Tu plan empieza el ${formatCivilDate("2026-12-07")}.`;
    await waitFor(() => expect(screen.getByText(reason)).toBeOnTheScreen());
    expectNeutralReason(screen, reason);
    expect(screen.queryByRole("button", { name: "Reservar esta clase" })).toBeNull();
    expectNoCancelRow(screen);
  });

  // V02-05: the server knew her Plan ends before the class; this phone did not yet.
  it("names the day her plan ends when the server gives it", async () => {
    const screen = await bookRefused({
      "POST /api/v1/sessions/session-1/bookings": refuse(
        "no_eligible_subscription",
        "No eligible Subscription: the Plan ends on 2026-11-27",
      ),
    });

    const reason = `Tu plan termina el ${formatCivilDate("2026-11-27")}.`;
    await waitFor(() => expect(screen.getByText(reason)).toBeOnTheScreen());
    expect(screen.getByRole("button", { name: "Comprar un plan" })).toBeOnTheScreen();
  });

  it.each([
    ["booking_during_freeze", "Tu plan está en pausa ese día.", "Elegir otro día"],
    [
      "guest_pass_last_place",
      "Una clase de invitada no puede tomar el último lugar.",
      "Elegir otra clase",
    ],
    ["guest_pass_already_used", "Ya usaste tu clase de invitada.", "Comprar un plan"],
    ["active_booking_exists", "Ya tienes una reserva en esta clase.", "Ver mi reserva"],
    ["no_eligible_subscription", "No te quedan clases en tu plan.", "Comprar un plan"],
  ])("says %s once and offers one next step", async (code, reason, action) => {
    const screen = await bookRefused({
      "POST /api/v1/sessions/session-1/bookings": refuse(code),
    });

    await waitFor(() => expect(screen.getByText(reason)).toBeOnTheScreen());
    expectNeutralReason(screen, reason);
    expect(screen.queryByRole("button", { name: "Reservar esta clase" })).toBeNull();
    expect(screen.getByRole("button", { name: action })).toBeOnTheScreen();
    expectNoCancelRow(screen);
  });

  it("goes back to the class list from «Elegir otra clase» (C04k5)", async () => {
    const screen = await bookRefused({
      "POST /api/v1/sessions/session-1/bookings": refuse("guest_pass_last_place"),
    });

    await fireEvent.press(await screen.findByRole("button", { name: "Elegir otra clase" }));

    await waitFor(() => expect(screen.queryByText("Sobre la clase")).toBeNull());
    expect(screen.getByTestId("browse-day-strip")).toBeOnTheScreen();
  });

  // Review of PR 455: back from Comprar un plan, the class is read afresh.
  it("forgets the refusal once she comes back from the plans", async () => {
    const screen = await bookRefused({
      "POST /api/v1/sessions/session-1/bookings": refuse("no_eligible_subscription"),
    });

    await fireEvent.press(await screen.findByRole("button", { name: "Comprar un plan" }));
    await waitFor(() => expect(screen.getByText("Elige tu plan")).toBeOnTheScreen());
    await fireEvent.press(within(screen.getByTestId("plans-header")).getByRole("button"));

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Reservar esta clase" })).toBeEnabled(),
    );
    expect(screen.queryByTestId("session-blocked-reason")).toBeNull();
  });

  // C04k: the owner's copy; Reservar stays on, as a retry may work.
  it("keeps Reservar on under the red network line (C04k)", async () => {
    const screen = await bookRefused({
      "POST /api/v1/sessions/session-1/bookings": () => jsonResponse({}, 500),
    });

    const line = "No pudimos reservar. Revisa tu conexión e inténtalo otra vez.";
    await waitFor(() => expect(screen.getByText(line)).toBeOnTheScreen());
    expect(screen.getByText(line)).toHaveStyle({ color: "#A04640" });
    expect(screen.getByRole("button", { name: "Reservar esta clase" })).toBeEnabled();
    expect(screen.queryByTestId("session-blocked-reason")).toBeNull();
  });

  // Follow-up 337d: a booking at that time lands on C04q, read again from the server.
  it("reads the class again on an overlap and shows the other booking (C04q)", async () => {
    const otherStartsAt = new Date(startsAt.getTime() - 30 * 60 * 1_000);
    let refused = false;
    const screen = await bookRefused({
      "/api/v1/sessions/session-1": () =>
        jsonResponse(
          refused
            ? {
                ...detail(3),
                yourBooking: {
                  relation: "overlapping",
                  bookingId: "booking-2",
                  classTypeName: "Mat Pilates",
                  startsAt: otherStartsAt.toISOString(),
                  endsAt: new Date(otherStartsAt.getTime() + 60 * 60 * 1_000).toISOString(),
                },
              }
            : detail(3),
        ),
      "POST /api/v1/sessions/session-1/bookings": () => {
        refused = true;
        return refuse("booking_overlap")();
      },
    });

    const reason = `Ya tienes otra reserva a las ${formatStartTime(otherStartsAt.toISOString())}.`;
    await waitFor(() => expect(screen.getByText(reason)).toBeOnTheScreen());
    expect(screen.queryByText("Ya tienes una reserva a esa hora.")).toBeNull();
    expect(screen.getByRole("button", { name: "Ver esa reserva" })).toBeOnTheScreen();
  });

  // V02-16: the server refuses a class that started or was cancelled with the
  // same code; only reading the class again tells them apart.
  it.each([
    ["started", "Esta clase ya empezó."],
    ["was cancelled", "Esta clase se canceló."],
  ])("says the class %s instead of blaming the connection", async (what, reason) => {
    let refused = false;
    const screen = await bookRefused({
      "/api/v1/sessions/session-1": () =>
        refused && what === "was cancelled"
          ? jsonResponse({ code: "session_not_found", status: 404 }, 404)
          : jsonResponse(detail(3)),
      "POST /api/v1/sessions/session-1/bookings": () => {
        refused = true;
        return jsonResponse({ code: "booking_access_denied", status: 403 }, 403);
      },
    });

    await waitFor(() => expect(screen.getByText(reason)).toBeOnTheScreen());
    expectNeutralReason(screen, reason);
    expect(screen.queryByText(/Revisa tu conexión/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Reservar esta clase" })).toBeNull();
    expectNoCancelRow(screen);
  });

  it("does not say the class started when the class could not be read", async () => {
    let refused = false;
    const screen = await bookRefused({
      "/api/v1/sessions/session-1": () =>
        refused ? jsonResponse({ status: 500 }, 500) : jsonResponse(detail(3)),
      "POST /api/v1/sessions/session-1/bookings": () => {
        refused = true;
        return jsonResponse({ code: "booking_access_denied", status: 403 }, 403);
      },
    });

    expect(
      await screen.findByText("No pudimos reservar. Revisa tu conexión e inténtalo otra vez."),
    ).toBeOnTheScreen();
    expect(screen.queryByText("Esta clase ya empezó.")).toBeNull();
  });

  // ADR-0060: a booking whose answer was lost is the same booking when she
  // taps again; as a new one it found her last class already spent.
  it("repeats a booking whose answer was lost with the same key", async () => {
    const keys: (string | null)[] = [];
    const screen = await bookRefused({
      "POST /api/v1/sessions/session-1/bookings": (init) => {
        keys.push(new Headers(init?.headers).get("idempotency-key"));
        if (keys.length === 1) throw new TypeError("Network request failed");
        return keys[1] === keys[0]
          ? jsonResponse({ id: "booking-1", subscriptionId: "subscription-1" }, 201)
          : refuse("no_eligible_subscription")();
      },
    });
    await screen.findByText("No pudimos reservar. Revisa tu conexión e inténtalo otra vez.");

    await fireEvent.press(screen.getByRole("button", { name: "Reservar esta clase" }));

    expect(await screen.findByRole("header", { name: "Mis reservas" })).toBeOnTheScreen();
    expect(keys).toHaveLength(2);
    expect(keys[1]).toBe(keys[0]);
  });

  it("books with a new key once the server answered the one before", async () => {
    const keys: (string | null)[] = [];
    const screen = await bookRefused({
      "POST /api/v1/sessions/session-1/bookings": (init) => {
        keys.push(new Headers(init?.headers).get("idempotency-key"));
        return refuse("booking_not_open")();
      },
    });
    await screen.findByText("Te avisaremos cuando puedas reservar.");

    await fireEvent.press(screen.getByRole("button", { name: "Reservar esta clase" }));

    await waitFor(() => expect(keys).toHaveLength(2));
    expect(keys[1]).not.toBe(keys[0]);
  });
});
