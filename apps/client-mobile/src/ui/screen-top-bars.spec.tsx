import { cleanup, render, within } from "@testing-library/react-native";
import { clearMobileQueryCache, MobileQueryProvider, textVariants } from "@pilates/mobile-core";
import type { ComponentType } from "react";

import { RescheduleScreen } from "../booking/reschedule-screen";
import { SessionDetailScreen } from "../booking/session-detail-screen";
import { ClientFetcherContext } from "../client-fetcher";
import { BookEvaluationScreen } from "../evaluations/book-evaluation-screen";
import { EvaluationAvailabilityScreen } from "../evaluations/evaluation-availability-screen";
import { PaymentStatusScreen } from "../payments/payment-status-screen";
import { PlanDetailScreen } from "../plans/plan-detail-screen";
import { CloseAccountScreen } from "../profile/close-account-screen";
import { EditProfileScreen } from "../profile/edit-profile-screen";
import { jsonResponse } from "../test-support";

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useIsFocused: () => true,
  useFocusEffect: jest.fn(),
  useNavigation: () => ({ goBack: jest.fn(), navigate: jest.fn(), popTo: jest.fn() }),
  useNavigationState: (select: (state: unknown) => unknown) =>
    mockNavigationState === undefined ? undefined : select(mockNavigationState),
}));

let mockNavigationState: unknown;

// 24 reads the signed-in identity only to end the session after closing.
jest.mock("@pilates/mobile-core", () => ({
  ...jest.requireActual("@pilates/mobile-core"),
  useMobileIdentity: () => ({ endSession: jest.fn() }),
}));

// Every request stays pending, so each screen shows its loading state.
const pending = (() => new Promise<Response>(() => undefined)) as typeof globalThis.fetch;

const booking = {
  bookingId: "booking-1",
  branchName: "Centro",
  classTypeName: "Reformer",
  endsAt: "2026-10-05T13:00:00.000Z",
  kind: "booking",
  sessionId: "session-1",
  startsAt: "2026-10-05T12:00:00.000Z",
  trainerName: "Emma Vargas",
};
const slot = {
  branchId: "branch-1",
  branchName: "Centro",
  durationMinutes: 45,
  endsAt: "2026-10-05T13:45:00.000Z",
  id: "slot-1",
  nutritionistName: "Gabriela Flores",
  startsAt: "2026-10-05T13:00:00.000Z",
};

// 10 «Pago» and 12 «Mi plan» draw their own header (follow-up 361). EncabezadoA (FIX-089): each screen's own name, never the parent's, in the
// shared 30 pt Lora title under the back arrow.
const screens: [string, ComponentType<never>, object, string][] = [
  ["06", RescheduleScreen as ComponentType<never>, { booking }, "Cambiar clase"],
  ["09", PlanDetailScreen as ComponentType<never>, { planId: "plan-1" }, "Detalle del plan"],
  ["13", EvaluationAvailabilityScreen as ComponentType<never>, {}, "Evaluación nutricional"],
  ["14", BookEvaluationScreen as ComponentType<never>, { slot }, "Confirma tu evaluación"],
  ["22", EditProfileScreen as ComponentType<never>, {}, "Editar perfil"],
  ["24", CloseAccountScreen as ComponentType<never>, {}, "Cerrar mi cuenta"],
];

// MOB-034: the Client screens draw the export's top bar, not «← Volver».
describe("The Client screens' top bar", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    mockNavigationState = undefined;
  });

  it.each(screens)("%s draws the bar with its title", async (_id, Component, params, title) => {
    const Screen = Component as ComponentType<{ route: { params: object } }>;
    const screen = await render(
      <MobileQueryProvider>
        <ClientFetcherContext.Provider value={pending}>
          <Screen route={{ params }} />
        </ClientFetcherContext.Provider>
      </MobileQueryProvider>,
    );

    const bar = screen.getByTestId("screen-top-bar");
    const label = within(bar).getByLabelText(title);
    expect(label).toHaveStyle({
      fontFamily: textVariants["titulo-pagina"].fontFamily,
      fontSize: textVariants["titulo-pagina"].fontSize,
    });
    expect(screen.getAllByLabelText(title)).toHaveLength(1);
  });

  // C04a (UI audit): «Clase» stood there only while it loaded, and the card moved up as it left.
  it("04 keeps only the way back while the class loads, and says so aloud", async () => {
    mockNavigationState = { index: 1, routes: [{ name: "Browse" }, { name: "SessionDetail" }] };
    const screen = await render(
      <MobileQueryProvider>
        <ClientFetcherContext.Provider value={pending}>
          <SessionDetailScreen route={{ params: { sessionId: "session-1" } }} />
        </ClientFetcherContext.Provider>
      </MobileQueryProvider>,
    );

    const bar = screen.getByTestId("screen-top-bar");
    expect(within(bar).getByLabelText("Volver a Reservar")).toBeOnTheScreen();
    expect(within(bar).queryByTestId("screen-top-bar-title-row")).toBeNull();
    expect(screen.queryByText("Clase")).toBeNull();
    expect(screen.getByRole("progressbar", { name: "Cargando clase" })).toBeOnTheScreen();
    // The same room over the card as the loaded class.
    expect(screen.getByTestId("session-detail-loading")).toHaveStyle({ paddingTop: 2 });
  });

  it("11 draws the shared bar, not a lone back link, when the payment is missing", async () => {
    // Audit CE-8 (C11a2): the back control names Inicio, the screen below.
    mockNavigationState = { index: 1, routes: [{ name: "Home" }, { name: "PaymentStatus" }] };
    const missing = (() =>
      Promise.resolve(
        jsonResponse({ code: "payment_not_found" }, 404),
      )) as unknown as typeof globalThis.fetch;
    const screen = await render(
      <MobileQueryProvider>
        <ClientFetcherContext.Provider value={missing}>
          <PaymentStatusScreen />
        </ClientFetcherContext.Provider>
      </MobileQueryProvider>,
    );

    const bar = await screen.findByTestId("screen-top-bar");
    expect(within(bar).getByLabelText("Tu pago")).toHaveStyle({
      fontSize: textVariants["titulo-pagina"].fontSize,
    });
    expect(within(bar).getByLabelText("Volver a Inicio")).toBeOnTheScreen();
    expect(within(bar).getByText("Inicio")).toBeOnTheScreen();
  });
});
