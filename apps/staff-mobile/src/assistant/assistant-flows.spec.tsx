import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { boliviaCivilDate, civilDateRange, clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import {
  expiredOverview,
  giftedOverview,
  minute,
  soonBooking,
  session,
  newClient,
  invitation,
  assistantRoutes,
  openClientSearch,
  openLucia,
} from "./assistant-fixtures";

jest.setTimeout(20_000);

describe("Assistant Client flows", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("searches Clients and opens the overview with the Subscription, quick actions, and history preview", async () => {
    const screen = await openClientSearch(assistantRoutes());

    await fireEvent.changeText(screen.getByPlaceholderText("Nombre, teléfono o correo"), "zz");
    await waitFor(() => {
      expect(screen.getByText("No encontramos a nadie")).toBeOnTheScreen();
    });
    // Board E-C03: the side drawing in its 148 pt disc.
    expect(screen.getByTestId("state-screen-illustration")).toHaveStyle({ height: 148 });
    // v2 S04: the empty search offers the new file directly.
    expect(screen.getByText("Revisa cómo lo escribiste o crea una ficha nueva.")).toBeOnTheScreen();
    expect(screen.getByTestId("client-search-empty-new-client")).toBeOnTheScreen();
    expect(screen.getByText("Asistente · Centro")).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByPlaceholderText("Nombre, teléfono o correo"), "luc");
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Ver clienta Lucía Fernández" })).toBeOnTheScreen();
    });
    expect(screen.getByText("🇧🇴 +591 70011001")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Ver clienta Lucía Fernández" }));
    await waitFor(() => {
      expect(screen.getByLabelText("Lucía Fernández")).toBeOnTheScreen();
    });
    // FIX-083 (Ficha pick A): one clear Lino plan card, then «Reservar clase».
    expect(screen.getByText("Paquete de 8 clases")).toBeOnTheScreen();
    // Follow-up 285: the count is `cifra-grande`, its unit `destacado`.
    expect(screen.getByText("5")).toHaveStyle({ fontFamily: "Lora_500Medium", fontSize: 34 });
    expect(screen.getByText("clases disponibles")).toBeOnTheScreen();
    expect(screen.getByText("5 de 8 del plan · vence el lun 12 oct")).toBeOnTheScreen();
    expect(screen.queryByText("Clases extra: 1 · Regalo de bienvenida")).toBeNull();
    expect(screen.getByText("Activa")).toBeOnTheScreen(); // E4 A: the 600 hero
    expect(screen.getByTestId("client-plan-card")).toHaveStyle({ backgroundColor: "#93615D" });
    expect(screen.getByRole("button", { name: "Reservar clase" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Registrar pago" })).toBeOnTheScreen();
    expect(screen.getByTestId("client-overview-bookings")).toBeOnTheScreen();
    expect(screen.getByTestId("client-overview-history")).toBeOnTheScreen();
  });

  it("shows the gift class with its origin on the Client summary", async () => {
    const screen = await openLucia({
      ...assistantRoutes(),
      "/api/v1/assistant/clients/client-lucia": () => jsonResponse(giftedOverview),
    });
    expect(screen.getByText("Clases extra: 1 · Regalo de bienvenida")).toBeOnTheScreen();
  });

  it("adds the extra classes to the available count and says where they come from", async () => {
    const screen = await openLucia({
      ...assistantRoutes(),
      "/api/v1/assistant/clients/client-lucia": () =>
        jsonResponse({
          ...giftedOverview,
          subscription: {
            ...giftedOverview.subscription,
            subscription: { ...giftedOverview.subscription.subscription, extraClasses: 2 },
          },
        }),
    });
    expect(screen.getByText("7")).toBeOnTheScreen();
    expect(screen.getByText("5 del plan + 2 extra · vence el lun 12 oct")).toBeOnTheScreen();
  });

  it("lists the Client's Bookings in their three states, cancels one after confirming, and shows the history by month", async () => {
    const cancelled = jest.fn();
    const screen = await openLucia({
      ...assistantRoutes(),
      "DELETE /api/v1/bookings/booking-far": () => {
        cancelled();
        return new Response(null, { status: 204 });
      },
    });

    await fireEvent.press(screen.getByTestId("client-overview-bookings"));
    await waitFor(() => {
      expect(screen.getByLabelText("Reservas de Lucía")).toBeOnTheScreen();
    });
    // v2 S21: Próximas | Historial under the title, card actions as text buttons.
    expect(screen.getByRole("tab", { name: "Próximas" })).toHaveProp("accessibilityState", {
      selected: true,
    });
    // Staff usability 3.2 (E-R07): «Cambiar de clase» and «Cancelar» on each booking.
    await waitFor(() => {
      expect(screen.getAllByRole("button", { name: "Cambiar de clase" })).toHaveLength(2);
    });
    expect(screen.getByText("En lista de espera")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Salir de la lista" })).toBeDisabled();
    expect(screen.getByText("Solo en tus sucursales")).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId("booking-cancel-booking-far"));
    await waitFor(() => {
      expect(screen.getByText("¿Cancelar esta reserva de Lucía Fernández?")).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: "Sí, cancelar la reserva" }));
    await waitFor(() => {
      expect(cancelled).toHaveBeenCalledTimes(1);
    });

    await fireEvent.press(screen.getByRole("tab", { name: "Historial" }));
    await waitFor(() => {
      expect(screen.getByRole("tab", { name: "Historial" })).toHaveProp("accessibilityState", {
        selected: true,
      });
    });
    await waitFor(() => {
      expect(screen.getByText("Septiembre 2026")).toBeOnTheScreen();
    });
    expect(screen.getByText("Agosto 2026")).toBeOnTheScreen();
    expect(screen.getAllByText("Emma Vargas · Centro")).toHaveLength(3);
  });

  // E-R13: inside the window «Cancelar» spends the class, through late-cancellation.
  it("cancels a Booking inside the window after saying the class is spent", async () => {
    const late = jest.fn();
    const deleted = jest.fn();
    const screen = await openLucia({
      ...assistantRoutes(),
      "POST /api/v1/bookings/booking-soon/late-cancellation": () => {
        late();
        return new Response(null, { status: 204 });
      },
      "DELETE /api/v1/bookings/booking-soon": () => {
        deleted();
        return new Response(null, { status: 409 });
      },
    });

    await fireEvent.press(screen.getByTestId("client-overview-bookings"));
    await fireEvent.press(await screen.findByTestId("booking-cancel-booking-soon"));
    const sheet = within(await screen.findByTestId("assistant-cancel-booking-sheet"));
    expect(sheet.getByText("¿Cancelar esta reserva de Lucía Fernández?")).toBeOnTheScreen();
    expect(sheet.getByText("Faltan menos de 2 h 30 para la clase.")).toBeOnTheScreen();
    expect(sheet.getByText(/^Mat Pilates · Hoy, \d\d:\d\d$/)).toBeOnTheScreen();
    await fireEvent.press(
      sheet.getByRole("button", { name: "Sí, cancelar y descontar la clase" }),
    );
    await waitFor(() => expect(late).toHaveBeenCalledTimes(1));
    expect(deleted).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByText("Reserva cancelada")).toBeOnTheScreen());
    expect(screen.queryByText("La clase volvió a su plan")).toBeNull();
  });

  it("books a Session for the Client and lands on her Bookings with the confirmation", async () => {
    const booked = jest.fn();
    const screen = await openLucia({
      ...assistantRoutes(),
      "POST /api/v1/sessions/session-1/bookings": (init) => {
        booked(JSON.parse(String(init?.body)));
        return jsonResponse({ id: "booking-new" }, 201);
      },
    });

    await fireEvent.press(screen.getByRole("button", { name: "Reservar clase" }));
    await waitFor(() => {
      expect(screen.getByLabelText("Reservar una clase")).toBeOnTheScreen();
    });
    // Redesign E-R01: the header names her, so the banner is gone here.
    expect(screen.queryByTestId("client-banner")).toBeNull();
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /^Reformer Pilates \d/ })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: /^Reformer Pilates \d/ }));
    await waitFor(() => {
      expect(screen.getByText("reservas")).toBeOnTheScreen();
    });
    // E-R03 keeps the banner; the «Se descuenta…» line is gone.
    expect(screen.getByText(/^Reservando para Lucía Fernández/)).toBeOnTheScreen();
    expect(
      screen.queryByText("Se descuenta 1 clase de su plan. Le avisamos por notificación."),
    ).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Reservar para Lucía" }));
    await waitFor(() => {
      expect(screen.getByText("Reserva confirmada")).toBeOnTheScreen();
    });
    expect(booked).toHaveBeenCalledWith({ clientId: "client-lucia" });
    expect(screen.getByLabelText("Reservas de Lucía")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: /^Volver/ }));
    await waitFor(() => {
      expect(screen.getByLabelText("Lucía Fernández")).toBeOnTheScreen();
    });
    expect(screen.queryByText(/^Reservando para Lucía Fernández/)).toBeNull();
  });

  it("reschedules a Booking inside the cancellation window and goes back to the overview from her Bookings", async () => {
    const rescheduled = jest.fn();
    const alternativeStart = new Date(new Date(soonBooking.startsAt).getTime() + minute);
    const { from: dayFrom, until: dayUntil } = civilDateRange(boliviaCivilDate(alternativeStart));
    const alternative = {
      ...session,
      id: "session-alt",
      startsAt: alternativeStart.toISOString(),
      endsAt: new Date(alternativeStart.getTime() + 50 * minute).toISOString(),
    };
    const screen = await openLucia({
      ...assistantRoutes(),
      [`/api/v1/sessions?branchId=branch-centro&from=${encodeURIComponent(dayFrom)}&until=${encodeURIComponent(dayUntil)}&limit=100`]:
        () => jsonResponse([alternative]),
      "POST /api/v1/bookings/booking-soon/reschedule": (init) => {
        rescheduled(JSON.parse(String(init?.body)));
        return jsonResponse({ id: "booking-moved" });
      },
    });

    await fireEvent.press(screen.getByTestId("client-overview-bookings"));
    await fireEvent.press(await screen.findByTestId("booking-reschedule-booking-soon"));
    await waitFor(() => {
      expect(screen.getByRole("header", { name: "Cambiar de clase" })).toBeOnTheScreen();
    });
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /^Reformer Pilates \d/ })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: /^Reformer Pilates \d/ }));
    await fireEvent.press(screen.getByRole("button", { name: "Confirmar cambio" }));
    await waitFor(() => {
      expect(rescheduled).toHaveBeenCalledWith({ targetSessionId: "session-alt" });
    });
    await waitFor(() => {
      expect(screen.getByLabelText("Reservas de Lucía")).toBeOnTheScreen();
    });

    await fireEvent.press(screen.getByRole("button", { name: /^Volver/ }));
    await waitFor(() => {
      expect(screen.getByLabelText("Lucía Fernández")).toBeOnTheScreen();
    });
    expect(screen.queryByRole("header", { name: "Cambiar de clase" })).toBeNull();
  });

  it("records a cash Payment for the Plan's full price, never Credit, and returns to the overview (PAY-005)", async () => {
    const paid = jest.fn();
    const screen = await openLucia({
      ...assistantRoutes(),
      "/api/v1/assistant/clients/client-lucia": () => jsonResponse(expiredOverview),
      "POST /api/v1/assistant/clients/client-lucia/cash-payments": (init) => {
        paid({
          body: JSON.parse(String(init?.body)),
          idempotencyKey: new Headers(init?.headers).get("idempotency-key"),
        });
        return jsonResponse(
          {
            payment: {
              id: "payment-cash",
              method: "cash",
              state: "confirmed",
              planId: "plan-8",
              planName: "Paquete de 8 clases",
              durationDays: 30,
              durationMonths: 1,
              classAllowance: 8,
              planPriceCentavos: 56_000,
              creditAppliedCentavos: 0,
              amountDueCentavos: 56_000,
              submittedAt: new Date().toISOString(),
              decidedAt: new Date().toISOString(),
              rejectionReason: null,
              subscriptionId: "subscription-2",
            },
            subscription: {
              id: "subscription-2",
              planName: "Paquete de 8 clases",
              originalClassAllowance: 8,
              remainingClassAllowance: 8,
              startsOn: "2026-09-22",
              endsOn: "2026-10-22",
            },
          },
          201,
        );
      },
    });

    await fireEvent.press(screen.getByRole("button", { name: "Registrar pago" }));
    await waitFor(() => {
      expect(screen.getByLabelText("Elige un plan")).toBeOnTheScreen();
    });
    expect(screen.getByText("Registrando pago para Lucía Fernández")).toBeOnTheScreen();
    // The quotes may still carry an older Credit figure; the screen ignores it.
    await waitFor(() => {
      expect(screen.getByText("Bs 560")).toBeOnTheScreen();
    });
    expect(screen.getByText("Bs 780")).toBeOnTheScreen();
    expect(screen.queryByText(/crédito/)).toBeNull();
    // BKM-005: S09 states validity in days, never months.
    expect(screen.getByText("8 clases · válido por 30 días")).toBeOnTheScreen();
    expect(screen.queryByText(/\bmes(es)?\b/)).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: /^Paquete de 8 clases,/ }));
    await waitFor(() => {
      expect(screen.getByLabelText("Registrar pago")).toBeOnTheScreen();
    });
    expect(screen.getByRole("radio", { name: /^Efectivo/ })).toHaveProp("accessibilityState", {
      checked: true,
      disabled: false,
    });
    expect(screen.getByText("Lucía Fernández · Paquete de 8 clases")).toBeOnTheScreen();
    expect(screen.queryByText("Crédito aplicado")).toBeNull();
    expect(screen.getByText("A cobrar")).toBeOnTheScreen();
    expect(screen.getByText("8 clases · Bs 560")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Confirmar Bs 560 en efectivo" }));
    await waitFor(() => {
      expect(screen.getByText("¡Pago registrado!")).toBeOnTheScreen();
    });
    expect(paid).toHaveBeenCalledWith({
      body: {
        planId: "plan-8",
        branchId: "branch-centro",
        invoiceData: null,
        startsOn: "2026-10-08",
      },
      idempotencyKey: expect.stringMatching(/^[0-9a-f-]{36}$/),
    });
    // v2: a centred state, «8 clases» once.
    expect(
      screen.getByText("El plan de Lucía ya está activo y el efectivo entró en la caja de hoy."),
    ).toBeOnTheScreen();
    expect(screen.getAllByText("8 clases")).toHaveLength(1);
    expect(screen.getByText("Cobrado en efectivo")).toBeOnTheScreen();
    expect(screen.getByText("jue 22 oct")).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId("cash-back-to-client"));
    await waitFor(() => {
      expect(screen.getByLabelText("Buscar clienta")).toBeOnTheScreen();
    });
    expect(screen.queryByText("¡Pago registrado!")).toBeNull();
  });

  it("goes back from a newly invited Client's overview to the search, not the form", async () => {
    const screen = await openClientSearch({
      ...assistantRoutes(),
      "POST /api/v1/assistant/client-invitations": () =>
        jsonResponse({ status: "invited", clientId: "client-new", email: "ana@example.com" }, 201),
      "/api/v1/assistant/clients/client-new": () =>
        jsonResponse({
          client: newClient,
          subscription: { status: "none", subscription: null },
          nextBooking: null,
          recentHistory: [],
          creditAvailableCentavos: 0,
        }),
      "/api/v1/assistant/client-invitations/client-new": () => jsonResponse(invitation),
    });

    await fireEvent.press(screen.getByTestId("client-search-new-client"));
    await waitFor(() => {
      expect(screen.getByLabelText("Nueva clienta")).toBeOnTheScreen();
    });
    await fireEvent.changeText(screen.getByLabelText("Nombre"), "Ana Nueva");
    await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "ana@example.com");
    await fireEvent.changeText(screen.getByLabelText("Celular"), "70000001");
    await fireEvent.press(screen.getByRole("radio", { name: "Instagram" }));
    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));
    await waitFor(() => {
      expect(screen.getByLabelText("Ana Nueva")).toBeOnTheScreen();
    });

    await fireEvent.press(screen.getByRole("button", { name: /^Volver/ }));
    await waitFor(() => {
      expect(screen.getByLabelText("Buscar clienta")).toBeOnTheScreen();
    });
    expect(screen.queryByRole("button", { name: "Crear cuenta" })).toBeNull();
  });

  it("invites a new Client, shows the pending invitation on her overview, and cancels it", async () => {
    const invited = jest.fn();
    const cancelledInvitation = jest.fn();
    const screen = await openClientSearch({
      ...assistantRoutes(),
      "POST /api/v1/assistant/client-invitations": (init) => {
        invited(JSON.parse(String(init?.body)));
        return jsonResponse(
          { status: "invited", clientId: "client-new", email: "ana@example.com" },
          201,
        );
      },
      "/api/v1/assistant/clients/client-new": () =>
        jsonResponse({
          client: newClient,
          subscription: { status: "none", subscription: null },
          nextBooking: null,
          recentHistory: [],
          creditAvailableCentavos: 0,
        }),
      "/api/v1/assistant/client-invitations/client-new": () => jsonResponse(invitation),
      "POST /api/v1/assistant/client-invitations/client-new/cancellation": () => {
        cancelledInvitation();
        return new Response(null, { status: 204 });
      },
    });

    await fireEvent.press(screen.getByTestId("client-search-new-client"));
    await waitFor(() => {
      expect(screen.getByLabelText("Nueva clienta")).toBeOnTheScreen();
    });
    expect(
      screen.getByText("Le enviaremos un enlace de activación al correo. Vence en 7 días."),
    ).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText("Nombre"), " Ana Nueva ");
    await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "Ana@Example.com");
    await fireEvent.changeText(screen.getByLabelText("Celular"), "+591 70000000");
    await fireEvent.press(screen.getByRole("radio", { name: "Instagram" }));
    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));

    await waitFor(() => {
      expect(screen.getByLabelText("Ana Nueva")).toBeOnTheScreen();
    });
    expect(invited).toHaveBeenCalledWith({
      acquisitionChannel: "instagram",
      name: "Ana Nueva",
      email: "Ana@Example.com",
      phone: "+591 70000000",
    });
    // v2 S06: one status line, «Reenviar enlace», and a menu for the rest.
    expect(screen.getByText("Sin plan activo")).toBeOnTheScreen();
    expect(
      screen.getByText("Puede comprar su plan ahora, aunque todavía no haya activado su cuenta."),
    ).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Reservar clase" })).toBeNull();
    await waitFor(() => {
      expect(screen.getByText("Cuenta pendiente de activación")).toBeOnTheScreen();
    });
    expect(screen.getByText("El enlace venció el mar 29 sept")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Reenviar enlace" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Cambiar correo" })).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Más opciones de la invitación" }));
    expect(screen.getByText("Invitación de Ana")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: /^Cambiar correo/ })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: /^Cancelar invitación/ }));
    await waitFor(() => {
      expect(screen.getByText("¿Cancelar la invitación de Ana Nueva?")).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: "Sí, cancelar invitación" }));
    await waitFor(() => {
      expect(screen.getByLabelText("Buscar clienta")).toBeOnTheScreen();
    });
    expect(cancelledInvitation).toHaveBeenCalledTimes(1);
  });
});
