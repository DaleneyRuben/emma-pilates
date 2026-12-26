import { act, cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { DeviceEventEmitter, ScrollView } from "react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";
import { openProfile, openProfileOnTablet, readRoutes } from "./profile-test-support";

jest.setTimeout(20_000);

const active = {
  status: "active",
  subscription: {
    id: "subscription-1",
    planName: "Mensual 16 clases",
    originalClassAllowance: 16,
    remainingClassAllowance: 11,
    startsOn: "2026-09-01",
    endsOn: "2026-09-30",
  },
};

const booking = (kind: "booking" | "waitlist", id: string) => ({
  kind,
  ...(kind === "booking" ? { bookingId: id } : { waitlistEntryId: id }),
  sessionId: `session-${id}`,
  branchId: "branch-1",
  classTypeName: "Reformer Pilates",
  trainerName: "Emma Vargas",
  branchName: "Centro",
  startsAt: "2030-10-01T13:00:00.000Z",
  endsAt: "2030-10-01T14:00:00.000Z",
});

const evaluation = {
  id: "evaluation-1",
  slotId: "slot-1",
  state: "booked",
  startsAt: "2030-10-02T13:00:00.000Z",
  endsAt: "2030-10-02T13:45:00.000Z",
  durationMinutes: 45,
  branchId: "branch-1",
  branchName: "Centro",
  nutritionistName: "Gabriela Flores",
  cancellableUntil: "2030-10-02T10:00:00.000Z",
  cancellable: true,
};

const payment = (state: "pending" | "confirmed") => ({
  id: "payment-1",
  method: "transfer",
  state,
  planId: "plan-1",
  planName: "Mensual 16 clases",
  durationDays: 30,
  durationMonths: 1,
  classAllowance: 16,
  planPriceCentavos: 105_000,
  creditAppliedCentavos: 0,
  amountDueCentavos: 105_000,
  submittedAt: "2026-09-01T12:00:00.000Z",
});

const closureRoutes = (overrides: Record<string, (init?: RequestInit) => Response> = {}) => ({
  ...readRoutes,
  "/api/v1/clients/current/subscription": () => jsonResponse(active),
  "/api/v1/clients/current/credit": () =>
    jsonResponse({ availableCentavos: 12_000, reservedCentavos: 0, activity: [] }),
  "/api/v1/bookings": () =>
    jsonResponse([booking("booking", "b1"), booking("booking", "b2"), booking("waitlist", "w1")]),
  "/api/v1/evaluations?scope=upcoming": () =>
    jsonResponse({ items: [evaluation], hasMore: false, nextCursor: null }),
  "/api/v1/payments/current": () => jsonResponse(payment("confirmed")),
  ...overrides,
});

async function openClosure(routes = closureRoutes(), tablet = false) {
  const runtime = createClientRuntime(routeFetcher(routes));
  const screen = await (tablet ? openProfileOnTablet : openProfile)(runtime);

  // Follow-up 293: a link in Perfil's footer.
  await fireEvent.press(screen.getByRole("link", { name: "Cerrar mi cuenta" }));
  await waitFor(() => {
    expect(screen.getByText("Al cerrar tu cuenta:")).toBeOnTheScreen();
  });

  return { runtime, screen };
}

/** The form does not fit: the events reach its scroll view from a piece inside it. */
async function overflow(screen: Awaited<ReturnType<typeof openClosure>>["screen"]) {
  const inside = screen.getByTestId("close-account-lead");
  await fireEvent(inside, "layout", {
    nativeEvent: { layout: { height: 400, width: 358, x: 16, y: 160 } },
  });
  await fireEvent(inside, "contentSizeChange", 358, 620);
}

describe("Cerrar mi cuenta", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("lists what closing does and waits for the password", async () => {
    const { screen } = await openClosure();

    // C24: each consequence is a row on one white card, its icon on a 100
    // disc (kit `icoDisc`, audit row 28: a 50 disc hardly showed on the card).
    expect(screen.getByTestId("close-account-lines")).toHaveStyle({
      backgroundColor: "transparent",
      borderRadius: 0,
    });
    expect(screen.getAllByTestId("close-account-disc")[0]).toHaveStyle({
      backgroundColor: "#EFE1DD",
    });
    for (const line of [
      "Cancelamos tus 2 reservas futuras y tu evaluación nutricional pendiente. No se descuenta nada.",
      "Sales de 1 lista de espera.",
      "Tu plan Mensual 16 clases termina hoy. No se devuelve dinero y pierdes las 11 clases que te quedan.",
      "Cerramos tu sesión en todos tus dispositivos.",
      "Tu correo queda libre por si quieres registrarte de nuevo.",
    ]) {
      expect(screen.getByText(line)).toBeOnTheScreen();
    }
    expect(screen.queryByText(/crédito/)).toBeNull();
    expect(screen.getByRole("button", { name: "Cerrar mi cuenta" })).toBeDisabled();
    // C24: the off button keeps its own label; the field says what is needed,
    // with no placeholder.
    expect(screen.queryByText("Escribe tu contraseña para confirmar")).toBeNull();
    expect(screen.queryByPlaceholderText("Tu contraseña")).toBeNull();

    await fireEvent.changeText(screen.getByLabelText("Tu contraseña, para confirmar"), "secret");

    expect(screen.getByRole("button", { name: "Cerrar mi cuenta" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Cerrar mi cuenta" })).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderColor: "#A04640",
    });
  });

  it("closes the Account, forgets the session, and shows the notice on the login screen", async () => {
    const closure = jest.fn(() =>
      jsonResponse({
        closedWaitlistEntries: 1,
        cancelledBookings: 2,
        cancelledEvaluations: 1,
        forfeitedClasses: 11,
        forfeitedCreditCentavos: 12_000,
      }),
    );
    const { runtime, screen } = await openClosure(
      closureRoutes({ "POST /api/v1/accounts/current/closure": closure }),
    );

    await fireEvent.changeText(screen.getByLabelText("Tu contraseña, para confirmar"), "secret");
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar mi cuenta" }));

    await waitFor(() => {
      expect(
        screen.getByText("Cerramos tu cuenta. Gracias por entrenar con nosotras."),
      ).toBeOnTheScreen();
    });
    expect(closure).toHaveBeenCalledTimes(1);
    const init = (closure.mock.calls[0] as unknown as [RequestInit])[0];
    expect(JSON.parse(String(init.body))).toEqual({ password: "secret", keepPromotions: false });
    expect(runtime.sessionManager.endLocally).toHaveBeenCalledWith({
      accountId: "account-1",
      role: "client",
    });
    expect(runtime.sessionManager.logout).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Iniciar sesión" })).toBeOnTheScreen();
  });

  // BE-021 (ADR-0097): the Client may keep a Promotion Contact; nothing is pre-ticked.
  it("says what is erased and sends the promotions choice the Client ticks", async () => {
    const closure = jest.fn(() =>
      jsonResponse({
        closedWaitlistEntries: 0,
        cancelledBookings: 0,
        cancelledEvaluations: 0,
        forfeitedClasses: 0,
        forfeitedCreditCentavos: 0,
      }),
    );
    const { screen } = await openClosure(
      closureRoutes({ "POST /api/v1/accounts/current/closure": closure }),
    );
    const box = screen.getByRole("checkbox", {
      name: "Quiero seguir recibiendo promociones de Emma Pilates Studio",
    });

    expect(
      screen.getByText(
        "Borramos tu nombre, correo, teléfono y foto. El estudio conserva tus pagos y tus clases sin tus datos, para su contabilidad.",
      ),
    ).toBeOnTheScreen();
    expect(
      screen.getByText(
        "Guardamos solo tu nombre, correo y teléfono para enviarte promociones. Puedes pedir que paremos cuando quieras.",
      ),
    ).toBeOnTheScreen();
    expect(box).not.toBeChecked();

    await fireEvent.press(box);
    expect(box).toBeChecked();
    await fireEvent.changeText(screen.getByLabelText("Tu contraseña, para confirmar"), "secret");
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar mi cuenta" }));

    await waitFor(() => {
      expect(closure).toHaveBeenCalledTimes(1);
    });
    const init = (closure.mock.calls[0] as unknown as [RequestInit])[0];
    expect(JSON.parse(String(init.body))).toEqual({ password: "secret", keepPromotions: true });
  });

  // MOB-060: the destructive button shows it is working while closing.
  it("shows Cerrar mi cuenta busy while the closure is in flight", async () => {
    const { screen } = await openClosure(
      closureRoutes({
        "POST /api/v1/accounts/current/closure": () =>
          new Promise<Response>(() => undefined) as unknown as Response,
      }),
    );

    await fireEvent.changeText(screen.getByLabelText("Tu contraseña, para confirmar"), "secret");
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar mi cuenta" }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Cerrar mi cuenta" })).toBeBusy();
    });
  });

  it("shows a wrong password under the field and keeps the screen", async () => {
    const { screen } = await openClosure(
      closureRoutes({
        "POST /api/v1/accounts/current/closure": () =>
          jsonResponse({ code: "current_password_incorrect", status: 400 }, 400),
      }),
    );

    await fireEvent.changeText(screen.getByLabelText("Tu contraseña, para confirmar"), "wrong");
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar mi cuenta" }));

    await waitFor(() => {
      expect(screen.getByText("La contraseña no es correcta.")).toBeOnTheScreen();
    });
    expect(screen.getByRole("button", { name: "Cerrar mi cuenta" })).toBeEnabled();
  });

  it("explains a network failure and keeps the password", async () => {
    const { screen } = await openClosure(
      closureRoutes({
        "POST /api/v1/accounts/current/closure": () =>
          jsonResponse({ code: "internal_error", status: 500 }, 500),
      }),
    );

    await fireEvent.changeText(screen.getByLabelText("Tu contraseña, para confirmar"), "secret");
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar mi cuenta" }));

    await waitFor(() => {
      expect(
        screen.getByText("No pudimos cerrar tu cuenta. Inténtalo de nuevo."),
      ).toBeOnTheScreen();
    });
    // C24e: the box leads with an 18 pt ink alert before the sentence.
    const box = screen.getByTestId("close-account-failure");
    expect(box).toHaveStyle({ flexDirection: "row", gap: 10 });
    expect(within(box).getByTestId("glyph-alert", { includeHiddenElements: true })).toHaveProp(
      "width",
      18,
    );
    expect(screen.getByLabelText("Tu contraseña, para confirmar").props.value).toBe("secret");
  });

  it("does not offer closure while a transfer awaits review", async () => {
    const runtime = createClientRuntime(
      routeFetcher(
        closureRoutes({
          "/api/v1/payments/current": () => jsonResponse(payment("pending")),
        }),
      ),
    );
    const screen = await openProfile(runtime);

    await fireEvent.press(screen.getByRole("link", { name: "Cerrar mi cuenta" }));

    await waitFor(() => {
      expect(
        screen.getByText("Podrás cerrarla cuando el estudio revise tu pago."),
      ).toBeOnTheScreen();
    });
    // C24b: the state around its button, with no lines (344u), the hourglass on a
    // 64 pt rosa 100 disc with no shadow.
    expect(screen.getByRole("header", { name: "Tienes un pago en revisión" })).toBeOnTheScreen();
    expect(screen.getByTestId("close-account-pending")).toHaveStyle({
      backgroundColor: "transparent",
      borderBottomWidth: 0,
      borderRadius: 0,
      borderTopWidth: 0,
    });
    expect(screen.getByTestId("state-screen-disc", { includeHiddenElements: true })).toHaveStyle({
      backgroundColor: "#EFE1DD",
      height: 64,
    });
    expect(screen.queryByLabelText("Tu contraseña, para confirmar")).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Listo" }));
    await waitFor(() => {
      expect(screen.getByText("Sofía Guzmán")).toBeOnTheScreen();
    });
  });

  // Follow-up 289 (24T): the consequences beside the confirmation on a tablet,
  // the button closing the right column instead of a footer.
  it("puts the consequences beside the confirmation on a tablet", async () => {
    const { screen } = await openClosure(closureRoutes(), true);

    const left = screen.getByTestId("tablet-columns-left");
    const right = screen.getByTestId("tablet-columns-right");
    expect(left).toHaveStyle({ flex: 1 });
    expect(right).toHaveStyle({ flex: 1 });
    expect(within(left).getByTestId("close-account-lines")).toBeOnTheScreen();
    const card = within(right).getByTestId("close-account-confirm-card");
    expect(within(card).getByLabelText("Tu contraseña, para confirmar")).toBeOnTheScreen();
    expect(within(card).getByRole("button", { name: "Cerrar mi cuenta" })).toBeDisabled();
    expect(within(card).getByRole("button", { name: "Cancelar" })).toBeOnTheScreen();
  });

  // Follow-up 379: the password was under the fold and nothing said so.
  it("fades over the buttons while the password is still below", async () => {
    const { screen } = await openClosure();
    expect(screen.queryByTestId("foot-fade")).toBeNull();

    await overflow(screen);
    expect(screen.getByTestId("foot-fade")).toHaveProp("pointerEvents", "none");

    await fireEvent.scroll(screen.getByTestId("close-account-lead"), {
      nativeEvent: { contentOffset: { x: 0, y: 220 } },
    });
    expect(screen.queryByTestId("foot-fade")).toBeNull();
  });

  it("moves to its end for the password, so the fade never covers it", async () => {
    const { screen } = await openClosure();
    const scrollToEnd = jest
      .spyOn(ScrollView.prototype as { scrollToEnd: () => void }, "scrollToEnd")
      .mockImplementation(() => undefined);
    await overflow(screen);
    expect(scrollToEnd).not.toHaveBeenCalled();

    await act(async () => {
      DeviceEventEmitter.emit("keyboardDidShow", {
        endCoordinates: { height: 300, screenX: 0, screenY: 500, width: 390 },
      });
    });

    expect(scrollToEnd).toHaveBeenCalledWith({ animated: true });
  });

  it("has no fade on a tablet, whose buttons are inside the content", async () => {
    const { screen } = await openClosure(closureRoutes(), true);
    await overflow(screen);

    expect(screen.queryByTestId("foot-fade")).toBeNull();
  });
});
