import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import type { ClientHealthPausesDto } from "@pilates/api-contracts";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { assistantRoutes, overview } from "../assistant/assistant-fixtures";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import { activePause, boardToday, noPauses } from "./health-pause-fixtures";

type Routes = Parameters<typeof routeFetcher>[0];
type Role = "administrator" | "assistant" | "coordinator";

const andrea = {
  id: "client-andrea",
  name: "Andrea Rocha",
  email: "andrea@ejemplo.com",
  phone: "+591 70066006",
  accountStatus: "active",
  photo: null,
};

const file = "/api/v1/assistant/clients/client-andrea";
export const pausesPath = "/api/v1/administrator/clients/client-andrea/health-pauses";

export const andreaOverview = {
  ...overview,
  client: andrea,
  nextBooking: null,
  recentHistory: [],
  subscription: {
    status: "active",
    subscription: {
      ...overview.subscription.subscription,
      planName: "Paquete de 12 clases",
      originalClassAllowance: 12,
      remainingClassAllowance: 6,
      startsOn: "2026-11-12",
      endsOn: "2026-12-11",
    },
  },
};

/** Her file while a pause of either kind runs or waits for its first day. */
export const pausedOverview = (freeze = {}) => ({
  ...andreaOverview,
  subscription: {
    ...andreaOverview.subscription,
    freeze: {
      id: activePause.id,
      state: "approved",
      startsOn: activePause.startsOn,
      endsOn: activePause.endsOn,
      ...freeze,
    },
  },
});

export const pausesOf = (pauses: ClientHealthPausesDto["pauses"]): ClientHealthPausesDto => ({
  ...noPauses,
  pauses,
});

/** The boards' day, Friday 27 November 2026 at 11:00, with timers that still run. */
export function useBoardDay() {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date(`${boardToday}T15:00:00.000Z`), advanceTimers: true });
  });
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.useRealTimers();
  });
}

export function pauseFetcher(role: Role, extra: Routes = {}) {
  return routeFetcher({
    ...assistantRoutes(),
    "/api/v1/staff-members/current": () =>
      jsonResponse({
        id: "staff-ana",
        name: "Ana Méndez",
        email: "ana@example.com",
        phone: null,
        role,
        branches: [],
      }),
    "/api/v1/administrator/contact-alerts": () => jsonResponse({ items: [], totalItems: 0 }),
    "/api/v1/administrator/clients/client-andrea/contacts": () => jsonResponse({ items: [] }),
    "/api/v1/assistant/clients?query=and": () => jsonResponse([andrea]),
    [file]: () => jsonResponse(andreaOverview),
    [pausesPath]: () => jsonResponse(noPauses),
    ...extra,
  });
}

/** Clientas › «and» › Andrea's file, on a phone or in the tablet's panel. */
export async function openAndrea(role: Role, extra: Routes = {}) {
  const fetcher = pauseFetcher(role, extra);
  const screen = await render(<App runtime={createStaffRuntime(fetcher, role)} />);
  await fireEvent.press(await screen.findByTestId("tab-clients"));
  await fireEvent.changeText(
    await screen.findByPlaceholderText("Nombre, teléfono o correo"),
    "and",
  );
  await fireEvent.press(
    await screen.findByRole("button", { name: /^Ver clienta Andrea Rocha/ }, { timeout: 5_000 }),
  );
  await waitFor(() => expect(screen.getByTestId("client-overview-rows")).toBeOnTheScreen());
  return { fetcher, screen };
}

export type Screen = Awaited<ReturnType<typeof openAndrea>>["screen"];

export async function openPauseForm(role: Role, extra: Routes = {}) {
  const opened = await openAndrea(role, extra);
  await fireEvent.press(await opened.screen.findByRole("button", { name: "Pausa por salud" }));
  await waitFor(() =>
    expect(opened.screen.getByRole("header", { name: "Pausa por salud" })).toBeOnTheScreen(),
  );
  return opened;
}

/** Opens a date's sheet, touches a day of the month shown (or the next) and uses it. */
export async function pickDay(screen: Screen, row: RegExp, day: string, months = 0) {
  await fireEvent.press(await screen.findByRole("button", { name: row }));
  const sheet = within(await screen.findByTestId("health-pause-calendar"));
  for (let step = 0; step < Math.abs(months); step += 1) {
    await fireEvent.press(
      sheet.getByRole("button", { name: months > 0 ? "Mes siguiente" : "Mes anterior" }),
    );
  }
  await fireEvent.press(sheet.getByRole("button", { name: day }));
  await fireEvent.press(screen.getByRole("button", { name: "Usar esta fecha" }));
}

export const bodiesTo = (fetcher: jest.Mock, method: string, path: string) =>
  (fetcher.mock.calls as [string, RequestInit | undefined][])
    .filter(([url, init]) => url === path && init?.method === method)
    .map(([, init]) => JSON.parse(String(init?.body)) as unknown);

/** What the notes of a call say, to compare two sends of the same pause. */
export const idempotencyKeys = (fetcher: jest.Mock, path: string) =>
  (fetcher.mock.calls as [string, RequestInit | undefined][])
    .filter(([url, init]) => url === path && init?.method === "POST")
    .map(([, init]) => new Headers(init?.headers).get("idempotency-key"));
