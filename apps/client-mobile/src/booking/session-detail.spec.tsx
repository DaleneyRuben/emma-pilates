import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache, createMemoryPushPlatform } from "@pilates/mobile-core";

import { jsonResponse, studioRules } from "../test-support";
import {
  classType,
  detail,
  endsAt,
  insideWindowStartsAt,
  openDetail,
  startsAt,
} from "./session-detail-test-support";

jest.setTimeout(20_000);

describe("Client Session detail", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  // FIX-081 (finding 118), FIX-090: the row beside his name reads «Instructor».
  it("names a male Trainer «Instructor»", async () => {
    const { screen } = await openDetail({
      "/api/v1/sessions/session-1": () =>
        jsonResponse({ ...detail(3), trainerName: "Diego Paz", trainerGender: "male" }),
    });

    const facts = within(screen.getByTestId("session-facts"));
    await waitFor(() => expect(facts.getByText("Diego Paz")).toBeOnTheScreen());
    expect(facts.getByText("Instructor")).toBeOnTheScreen();
  });

  it("shows the Session facts and books with an idempotency key", async () => {
    const booked = jest.fn();
    const { screen, consumeAllowance } = await openDetail({
      "POST /api/v1/sessions/session-1/bookings": (init) => {
        booked(new Headers(init?.headers).get("idempotency-key"));
        consumeAllowance();
        return jsonResponse({ id: "booking-1" }, 201);
      },
    });

    // C4 A: the block carries the day, the time and the minutes; the
    // Trainer, the Branch, the places and the free-cancellation limit are
    // rows of a quiet table (session-detail-layout.spec).
    const facts = within(screen.getByTestId("session-facts"));
    expect(facts.getByText("Emma Vargas")).toBeOnTheScreen();
    expect(facts.getByText("Instructora")).toBeOnTheScreen();
    expect(facts.getByText("Centro")).toBeOnTheScreen();
    // Walkthrough n.º 27: the limit names its day.
    expect(facts.getByText("Cancela y vuelve a tu plan hasta")).toBeOnTheScreen();
    expect(screen.getByText(/^75 minutos · termina /)).toBeOnTheScreen();
    expect(facts.getByText("3 lugares")).toBeOnTheScreen();
    expect(screen.getByText(classType.description)).toBeOnTheScreen();
    // C04: the button stands alone, with no «Usarás 1 de tus 5 clases.».
    expect(screen.queryByText(/^Usarás/)).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Reservar esta clase" }));

    await waitFor(() => {
      expect(screen.getByText("Reserva confirmada")).toBeOnTheScreen();
    });
    expect(booked).toHaveBeenCalledWith(expect.stringMatching(/^[0-9a-f-]{36}$/));
    expect(screen.getByText("Te quedan 4 clases en tu plan")).toBeOnTheScreen();
    // Follow-up 225 §7: the toast stays until its × closes it.
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar aviso" }));
    await waitFor(() => expect(screen.queryByText("Reserva confirmada")).toBeNull());
  });

  it("does not count plan classes after a guest pass booking", async () => {
    let spent = false;
    const guest = () => ({
      status: "active" as const,
      subscription: {
        id: "subscription-guest",
        planName: "Pase de invitada",
        originalClassAllowance: 1,
        remainingClassAllowance: spent ? 0 : 1,
        startsOn: "2026-09-11",
        endsOn: "2026-10-11",
      },
    });
    const { screen } = await openDetail({
      "/api/v1/clients/current/subscription": () => jsonResponse(guest()),
      "POST /api/v1/sessions/session-1/bookings": () => {
        spent = true;
        return jsonResponse({ id: "booking-guest" }, 201);
      },
    });
    await fireEvent.press(screen.getByRole("button", { name: "Reservar esta clase" }));
    await waitFor(() => expect(screen.getByText("Reserva confirmada")).toBeOnTheScreen());
    expect(screen.queryByText(/Te quedan \d+ clases en tu plan/)).toBeNull();
    // Walkthrough n.º 19 (C05j): good news, with the day and the time.
    expect(
      screen.getByText(
        /^Usaste tu pase de invitada\. ¡Te esperamos el [a-zé]{3} \d{1,2} a las \d{2}:\d{2}!$/,
      ),
    ).toBeOnTheScreen();
    expect(screen.queryByText("Tu pase de invitada ya se usó.")).toBeNull();
  });

  // MOB-070: joining inside the Cancellation Window is refused, so the
  // detail must not offer it. The window length comes from the studio rules.
  it("does not offer the Waitlist inside the Cancellation Window", async () => {
    const { screen } = await openDetail(
      {
        "/api/v1/studio-rules": () =>
          jsonResponse({ ...studioRules, cancellationWindowMinutes: 90 }),
      },
      5,
      0,
      {},
      insideWindowStartsAt,
    );

    expect(
      screen.queryByRole("button", { name: "Unirme a la lista de espera" }),
    ).not.toBeOnTheScreen();
    // C04h: the reason is the off button's own label.
    expect(screen.getByRole("button", { name: "Lista de espera cerrada" })).toBeDisabled();
    expect(screen.getByText("Lista de espera cerrada")).toBeOnTheScreen();
    expect(screen.queryByText(/Falta poco para la clase/)).toBeNull();
  });

  it("offers the Waitlist when the Session is full", async () => {
    const joined = jest.fn();
    const { screen } = await openDetail(
      {
        "POST /api/v1/sessions/session-1/waitlist-entries": () => {
          joined();
          return jsonResponse({ id: "entry-1" }, 201);
        },
      },
      5,
      0,
    );

    // C04b: no loose lines around the button.
    expect(screen.queryByText("La lista de espera no usa clases de tu plan")).toBeNull();
    expect(screen.queryByText("Te avisamos si se libera un lugar")).toBeNull();
    expect(screen.queryByRole("button", { name: "Reservar esta clase" })).not.toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Unirme a la lista de espera" }));

    // C04g: the hero's tag says it, and the footer offers the way out.
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Salir de la lista de espera" })).toBeOnTheScreen();
    });
    expect(
      within(screen.getByTestId("session-hero")).getByText("En lista de espera"),
    ).toBeOnTheScreen();
    expect(screen.queryByText("Ya estás en la lista de espera.")).toBeNull();
    expect(joined).toHaveBeenCalled();
  });

  // ADR-0067: the explanation follows the action that makes push useful.
  it("offers notifications once the Booking is confirmed", async () => {
    const { platform } = createMemoryPushPlatform("undetermined");
    const { screen } = await openDetail(
      {
        "POST /api/v1/sessions/session-1/bookings": () => jsonResponse({ id: "booking-1" }, 201),
      },
      5,
      3,
      { pushPlatform: platform },
    );

    await fireEvent.press(screen.getByRole("button", { name: "Reservar esta clase" }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Activar notificaciones" })).toBeOnTheScreen();
    });
    // Walkthrough n.º 16, board CP and OQ-6: the one copy for the Client app.
    expect(screen.getByText("No te pierdas ninguna clase")).toBeOnTheScreen();
    expect(
      screen.getByText("Te avisamos antes de cada clase y de novedades de tu plan."),
    ).toBeOnTheScreen();
  });

  // E6 (redesign-coverage, CP-B-30): when the waitlist refuses because a place
  // freed up, the class is read again and offers «Reservar esta clase».
  it("offers the booking when the waitlist answers that a place is free", async () => {
    let seats = 0;
    const { screen } = await openDetail(
      {
        "/api/v1/sessions/session-1": () =>
          jsonResponse({
            ...detail(seats),
            startsAt: startsAt.toISOString(),
            endsAt: endsAt.toISOString(),
          }),
        "POST /api/v1/sessions/session-1/waitlist-entries": () => {
          seats = 1;
          return jsonResponse({ code: "session_has_capacity", status: 409 }, 409);
        },
      },
      5,
      0,
    );

    await fireEvent.press(screen.getByRole("button", { name: "Unirme a la lista de espera" }));

    expect(await screen.findByRole("button", { name: "Reservar esta clase" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Unirme a la lista de espera" })).toBeNull();
  });

  it("offers notifications once the Client joins the Waitlist", async () => {
    const { platform } = createMemoryPushPlatform("undetermined");
    const { screen } = await openDetail(
      {
        "POST /api/v1/sessions/session-1/waitlist-entries": () =>
          jsonResponse({ id: "entry-1" }, 201),
      },
      5,
      0,
      { pushPlatform: platform },
    );

    await fireEvent.press(screen.getByRole("button", { name: "Unirme a la lista de espera" }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Activar notificaciones" })).toBeOnTheScreen();
    });
  });

  it("lets a guest pass book from the courtesy class", async () => {
    const { screen } = await openDetail({
      "/api/v1/clients/current/subscription": () =>
        jsonResponse({
          status: "active",
          subscription: {
            id: "pass-1",
            planName: "Pase de invitada",
            originalClassAllowance: 1,
            remainingClassAllowance: 0,
            startsOn: "2026-10-29",
            endsOn: "2026-11-27",
            extraClassesLine: "Clases extra: 1 · Cortesía",
          },
        }),
    });

    expect(screen.getByRole("button", { name: "Reservar esta clase" })).toBeEnabled();
    expect(screen.queryByText("No te quedan clases en tu plan.")).toBeNull();
  });

  it("disables booking without remaining classes and links to the Plans", async () => {
    const { screen } = await openDetail({}, 0, 3);

    expect(screen.getByRole("button", { name: "Reservar esta clase" })).toBeDisabled();
    // C04d: the reason is the off button's label, with no line under it.
    expect(screen.getByText("Sin clases en tu plan")).toBeOnTheScreen();
    expect(screen.queryByText("No te quedan clases en tu plan.")).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Comprar un plan" }));

    await waitFor(() => {
      expect(screen.getByText("Elige tu plan")).toBeOnTheScreen();
    });
  });

  // M17 (ADR-0016): no Weekly Cap. An older server's used week neither
  // turns Reservar off nor shows a count.
  it("books freely and says nothing about the week", async () => {
    const { screen } = await openDetail({
      "/api/v1/sessions/session-1": () => jsonResponse({ ...detail(3), classesLeftThisWeek: 0 }),
    });

    expect(screen.getByRole("button", { name: "Reservar esta clase" })).toBeEnabled();
    expect(screen.queryByTestId("session-week-notice")).toBeNull();
    expect(screen.queryByText(/semana/)).toBeNull();
    expect(screen.queryByText(/Podrás reservar de nuevo/)).toBeNull();
  });

  it("explains a rejected Booking with the problem code", async () => {
    const { screen } = await openDetail({
      "POST /api/v1/sessions/session-1/bookings": () =>
        jsonResponse({ code: "booking_overlap", status: 409, title: "Conflict" }, 409),
    });

    await fireEvent.press(screen.getByRole("button", { name: "Reservar esta clase" }));

    await waitFor(() => {
      expect(screen.getByText("Ya tienes una reserva a esa hora.")).toBeOnTheScreen();
    });
  });

  it.each([
    ["guest_pass_last_place", "Un pase de invitada no puede tomar el último lugar."],
    ["guest_pass_already_used", "Tu pase de invitada ya se usó."],
    ["booking_window_exceeded", "Esa clase todavía no abre para reservar."],
  ])("names a refused booking by %s", async (code, message) => {
    const { screen } = await openDetail({
      "POST /api/v1/sessions/session-1/bookings": () =>
        jsonResponse({ code, status: 409, title: "Conflict" }, 409),
    });

    await fireEvent.press(screen.getByRole("button", { name: "Reservar esta clase" }));

    await waitFor(() => {
      expect(screen.getByText(message)).toBeOnTheScreen();
    });
  });
});
