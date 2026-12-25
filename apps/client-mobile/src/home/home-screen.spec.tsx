import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { dehydrate, onlineManager, QueryClient } from "@tanstack/react-query";
import {
  clearMobileQueryCache,
  clearPersistedAccountCache,
  createMobilePersister,
  persistedCacheVersion,
} from "@pilates/mobile-core";

import App from "../../App";
import {
  createClientRuntime as createRuntime,
  jsonResponse,
  routeFetcher as createFetcher,
} from "../test-support";

const profile = {
  id: "client-1",
  name: "Lucía Fernández",
  email: "lucia@example.com",
  phone: "+591 70011001",
  referralCode: "REF-LUCIA",
};

const activeSubscription = {
  status: "active",
  subscription: {
    id: "subscription-1",
    planName: "Paquete de 8 clases",
    originalClassAllowance: 8,
    remainingClassAllowance: 5,
    startsOn: "2026-09-11",
    endsOn: "2026-11-11",
  },
};

const persistedProfile = {
  data: profile,
  status: 200,
};

const persistedSubscription = {
  data: activeSubscription,
  status: 200,
};

async function persistSeenQueries(): Promise<void> {
  const seeded = new QueryClient();
  seeded.setQueryData(["/api/v1/clients/current"], persistedProfile);
  seeded.setQueryData(["/api/v1/clients/current/subscription"], persistedSubscription);
  await createMobilePersister("account-1").persistClient({
    buster: persistedCacheVersion,
    clientState: dehydrate(seeded),
    timestamp: Date.now(),
  });
  seeded.clear();
}

describe("Client Home", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    onlineManager.setOnline(true);
    await clearPersistedAccountCache("account-1");
  });

  it("greets the Client and shows an active Subscription on the Plan row", async () => {
    const fetcher = createFetcher({
      "/api/v1/clients/current": () => jsonResponse(profile),
      "/api/v1/clients/current/subscription": () => jsonResponse(activeSubscription),
    });
    const screen = await render(<App runtime={createRuntime(fetcher)} />);

    await waitFor(() => {
      expect(screen.getByText("Hola, Lucía")).toBeOnTheScreen();
    });
    // Redesign C02: a white Plan card with its ring, no «Activo» pill and no
    // «Mi plan» pill; the whole card opens Mi plan.
    expect(screen.getByTestId("home-plan-card")).toHaveStyle({ backgroundColor: "#FFFDFA" });
    expect(screen.getByText("Paquete de 8 clases")).toBeOnTheScreen();
    // Follow-up 332 (C02o2): the classes left, and no end date on Inicio.
    expect(screen.getByText("Te quedan 5 clases")).toBeOnTheScreen();
    expect(screen.queryByText(/vence el/i)).toBeNull();
    expect(screen.queryByText("Activo")).toBeNull();
    expect(screen.queryByText("Ver detalle")).toBeNull();
    expect(screen.queryByRole("button", { name: "Mi plan" })).toBeNull();
    expect(screen.getByRole("button", { name: "Reservar una clase" })).toBeEnabled();
    expect(screen.queryByTestId("shortcut-lock", { includeHiddenElements: true })).toBeNull();
  });

  it("opens Mi plan from the Plan row", async () => {
    const fetcher = createFetcher({
      "/api/v1/clients/current": () => jsonResponse(profile),
      "/api/v1/clients/current/subscription": () => jsonResponse(activeSubscription),
    });
    const screen = await render(<App runtime={createRuntime(fetcher)} />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /^Mi plan, / })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: /^Mi plan, / }));

    await waitFor(() => {
      expect(screen.getByTestId("subscription-hero")).toBeOnTheScreen();
    });
  });

  // Follow-up 332 (C02q): five days or fewer before the end, the title warns.
  it("warns in the title when the Subscription ends tomorrow", async () => {
    const tomorrow = new Date(Date.now() + 86_400_000).toLocaleDateString("en-CA", {
      timeZone: "America/La_Paz",
    });
    const fetcher = createFetcher({
      "/api/v1/clients/current": () => jsonResponse(profile),
      "/api/v1/clients/current/subscription": () =>
        jsonResponse({
          status: "expiring_soon",
          subscription: { ...activeSubscription.subscription, endsOn: tomorrow },
        }),
    });
    const screen = await render(<App runtime={createRuntime(fetcher)} />);

    await waitFor(() => {
      expect(screen.getByText("Tu plan termina mañana")).toBeOnTheScreen();
    });
    expect(screen.queryByText("Paquete de 8 clases")).toBeNull();
  });

  it("shows the next booked class and opens Mis reservas from it", async () => {
    const fetcher = createFetcher({
      "/api/v1/clients/current": () => jsonResponse(profile),
      "/api/v1/clients/current/subscription": () => jsonResponse(activeSubscription),
      "/api/v1/bookings": () =>
        jsonResponse([
          {
            kind: "waitlist",
            waitlistEntryId: "waitlist-1",
            sessionId: "session-0",
            branchId: "branch-1",
            classTypeName: "Reformer",
            trainerName: "Ana Rojas",
            branchName: "Achumani",
            startsAt: "2099-11-02T12:00:00.000Z",
            endsAt: "2099-11-02T12:50:00.000Z",
          },
          {
            kind: "booking",
            bookingId: "booking-1",
            sessionId: "session-1",
            branchId: "branch-1",
            classTypeName: "Mat Pilates",
            trainerName: "Daniela Ortiz",
            branchName: "Achumani",
            startsAt: "2099-11-03T12:00:00.000Z",
            endsAt: "2099-11-03T12:50:00.000Z",
          },
        ]),
    });
    const screen = await render(<App runtime={createRuntime(fetcher)} />);

    // Redesign C02: the next class is the main card.
    await waitFor(() => {
      expect(screen.getByText(/^Tu próxima clase · /)).toBeOnTheScreen();
    });
    expect(screen.getByTestId("home-next-class")).toHaveStyle({ backgroundColor: "#DABDB8" });
    expect(screen.getByText("08:00 · Mat Pilates")).toHaveStyle({ color: "#6A4643" });
    expect(screen.getByText("Achumani · Daniela Ortiz")).toBeOnTheScreen();
    expect(screen.queryByText(/Reformer/)).toBeNull();

    // C02: «Ver mi reserva» on the main card opens Mis reservas.
    await fireEvent.press(screen.getByRole("link", { name: "Ver mi reserva" }));
    await waitFor(() => {
      expect(screen.getByRole("header", { name: "Mis reservas" })).toBeOnTheScreen();
    });
  });

  it("offers a Plan purchase and locks booking without an active Subscription", async () => {
    const fetcher = createFetcher({
      "/api/v1/clients/current": () => jsonResponse(profile),
      "/api/v1/clients/current/subscription": () =>
        jsonResponse({ status: "none", subscription: null }),
      "/api/v1/plans": () => jsonResponse([{ classAllowance: 8, priceCentavos: 56_000 }]),
    });
    const screen = await render(<App runtime={createRuntime(fetcher)} />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Comprar un plan" })).toBeOnTheScreen();
    });
    // Redesign C02b: the owner's title, the price as the white label, and
    // «Comprar un plan» as the one solid button under the card.
    expect(screen.getByText("Elige tu plan y empieza a moverte")).toBeOnTheScreen();
    expect(await screen.findByText("Desde Bs 560")).toBeOnTheScreen();
    // iPad tester: C02b and 02Tb draw no «Mat y Reformer» line under the title.
    expect(screen.queryByText("Mat y Reformer · paga por QR o en el estudio")).toBeNull();
    expect(screen.getByRole("button", { name: "Comprar un plan" })).toHaveStyle({
      backgroundColor: "#93615D",
    });
    // Follow-up 294 §2 (C02b): no lock without a Plan.
    expect(screen.queryByText("Necesitas un plan activo")).toBeNull();
    expect(screen.getByRole("button", { name: "Reservar una clase" })).toBeEnabled();
    expect(screen.queryByText("Activo")).not.toBeOnTheScreen();
    expect(screen.queryByTestId("shortcut-lock", { includeHiddenElements: true })).toBeNull();
    expect(screen.queryByText("Su primera clase es gratis")).toBeNull();
  });

  it("recovers from a failed load with a retry", async () => {
    let attempts = 0;
    const fetcher = createFetcher({
      "/api/v1/clients/current": () => jsonResponse(profile),
      "/api/v1/clients/current/subscription": () => {
        attempts += 1;
        return attempts === 1
          ? jsonResponse({ code: "unexpected_error", status: 500 }, 500)
          : jsonResponse(activeSubscription);
      },
    });
    const screen = await render(<App runtime={createRuntime(fetcher)} />);

    await waitFor(() => {
      expect(screen.getByText("No pudimos cargar tu inicio.")).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: "Reintentar" }));

    await waitFor(() => {
      expect(screen.getByText("Paquete de 8 clases")).toBeOnTheScreen();
    });
  });

  it("renders Inicio from the last loaded profile when the network fails", async () => {
    await persistSeenQueries();
    const fetcher = createFetcher({
      "/api/v1/clients/current": () => {
        // A phone's fetch (Expo) rejects with a plain Error.
        throw new Error("fetch failed: Could not connect to the server.");
      },
      "/api/v1/clients/current/subscription": () => {
        throw new Error("fetch failed: Could not connect to the server.");
      },
    });
    const screen = await render(<App runtime={createRuntime(fetcher)} />);

    await waitFor(() => {
      expect(screen.getByText("Hola, Lucía")).toBeOnTheScreen();
    });
    expect(screen.getByText("Paquete de 8 clases")).toBeOnTheScreen();
    // FIX-090: one offline notice. C02i3: on Inicio it is the white aviso strip
    // under the greeting, with the wifi glyph, instead of the top banner.
    expect(screen.getAllByText("Sin conexión. Mostrando lo último guardado.")).toHaveLength(1);
    const notice = screen.getByTestId("home-offline-notice");
    expect(notice).toHaveStyle({ backgroundColor: "#FFFDFA", borderRadius: 14 });
    expect(within(notice).getByTestId("glyph-wifi", { includeHiddenElements: true })).toBeTruthy();
    expect(within(notice).getByText("Sin conexión. Mostrando lo último guardado.")).toHaveStyle({
      fontSize: 14,
    });
    expect(screen.queryByText(/Mostrando tus datos/)).toBeNull();
    expect(screen.queryByText("No pudimos cargar tu inicio.")).not.toBeOnTheScreen();
  });

  it("shows the offline banner when only the subscription refresh fails over cached data", async () => {
    await persistSeenQueries();
    const fetcher = createFetcher({
      "/api/v1/clients/current": () => jsonResponse(profile),
      "/api/v1/clients/current/subscription": () => {
        throw new TypeError("Network request failed");
      },
    });
    const screen = await render(<App runtime={createRuntime(fetcher)} />);

    await waitFor(() => {
      expect(screen.getByText("Hola, Lucía")).toBeOnTheScreen();
    });
    expect(screen.getByText("Paquete de 8 clases")).toBeOnTheScreen();
    expect(screen.getByText("Sin conexión. Mostrando lo último guardado.")).toBeOnTheScreen();
  });

  it("says nothing about the connection when a refresh fails while the API answers", async () => {
    await persistSeenQueries();
    // An HTML 502 from a proxy: the API answered, the JSON parse throws.
    const fetcher = createFetcher({
      "/api/v1/clients/current": () => jsonResponse(profile),
      "/api/v1/clients/current/subscription": () => {
        throw new SyntaxError("JSON Parse error: Unexpected character: <");
      },
    });
    const screen = await render(<App runtime={createRuntime(fetcher)} />);

    await waitFor(() => {
      expect(screen.getByText("Hola, Lucía")).toBeOnTheScreen();
    });
    expect(screen.getByText("Paquete de 8 clases")).toBeOnTheScreen();
    expect(screen.queryByText(/Sin conexión/)).not.toBeOnTheScreen();
  });

  it("shows the load error when nothing was persisted and the network fails", async () => {
    const fetcher = createFetcher({
      "/api/v1/clients/current": () => {
        throw new TypeError("Network request failed");
      },
      "/api/v1/clients/current/subscription": () => {
        throw new TypeError("Network request failed");
      },
    });
    const screen = await render(<App runtime={createRuntime(fetcher)} />);

    await waitFor(() => {
      expect(screen.getByText("No pudimos cargar tu inicio.")).toBeOnTheScreen();
    });
    // FIX-090: the app's one banner says the connection failed, over the
    // screen's own error.
    expect(screen.getAllByText("Sin conexión. Mostrando lo último guardado.")).toHaveLength(1);
    expect(screen.queryByText("Hola, Lucía")).not.toBeOnTheScreen();
  });

  it("drops the offline banner and shows the fresh profile when the connection returns", async () => {
    await persistSeenQueries();
    let offline = true;
    const fetcher = createFetcher({
      "/api/v1/clients/current": () => {
        if (offline) throw new TypeError("Network request failed");
        return jsonResponse({ ...profile, name: "Lucía Actualizada" });
      },
      "/api/v1/clients/current/subscription": () => {
        if (offline) throw new TypeError("Network request failed");
        return jsonResponse(activeSubscription);
      },
    });
    onlineManager.setOnline(false);
    const screen = await render(<App runtime={createRuntime(fetcher)} />);

    await waitFor(() => {
      expect(screen.getByText("Hola, Lucía")).toBeOnTheScreen();
    });
    // Audit 5-03: promotions are not saved, so offline there is nothing to wait for.
    expect(screen.queryByLabelText("Cargando promociones")).toBeNull();
    offline = false;
    await act(async () => {
      onlineManager.setOnline(true);
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(screen.getByText("Paquete de 8 clases")).toBeOnTheScreen();
    expect(screen.queryByText("Sin conexión. Mostrando lo último guardado.")).not.toBeOnTheScreen();
  });
});
