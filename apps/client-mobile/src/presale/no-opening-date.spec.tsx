import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache, createMemoryPushPlatform } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import App from "../../App";
import { resetPhonePrompt } from "../home/phone-prompt";
import {
  baseRoutes,
  intent,
  openPlanDetail,
  payment,
  plan,
} from "../payments/purchase-test-support";
import { createClientRuntime, jsonResponse, routeFetcher, studioRules } from "../test-support";

jest.setTimeout(30_000);

// Plans can be on show while there is no date: the date alone decides.
const noDate = () => jsonResponse({ ...studioRules, openingDate: null, bookingOpen: false });
const soonTitle = "Muy pronto abrimos Emma Pilates Studio";
const ask = "Avísame cuando empiece la preventa";
const askedLine = "Te avisaremos cuando empiece la preventa.";

const windowSize = (width: number, height: number, fontScale = 1) =>
  jest.spyOn(Dimensions, "get").mockReturnValue({ fontScale, height, scale: 2, width });

async function openHome(routes: Parameters<typeof routeFetcher>[0] = {}) {
  const asked = { times: 0 };
  const { platform } = createMemoryPushPlatform("granted");
  const fetcher = routeFetcher({
    "/api/v1/clients/current": () =>
      jsonResponse({
        id: "client-1",
        name: "Gilian Torres",
        email: "gilian@example.com",
        phone: "+59170000021",
        referralCode: "REF-GILIAN",
      }),
    "/api/v1/clients/current/home": () =>
      jsonResponse({
        welcomeSeen: true,
        attendedThisWeek: 0,
        hasBooked: false,
        firstClass: null,
        presaleInterestRequested: asked.times > 0,
      }),
    "POST /api/v1/clients/current/presale-interest": () => {
      asked.times += 1;
      return new Response(null, { status: 204 });
    },
    "/api/v1/clients/current/subscription": () =>
      jsonResponse({ status: "none", subscription: null }),
    "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
    "/api/v1/studio-rules": noDate,
    "/api/v1/plans": () => jsonResponse([plan]),
    ...routes,
  });
  const screen = await render(
    <App runtime={createClientRuntime(fetcher, { pushPlatform: platform })} />,
  );
  await waitFor(() => expect(screen.getByText("Hola, Gilian")).toBeOnTheScreen(), {
    timeout: 10_000,
  });
  return { asked, fetcher, screen };
}

const openReservar = async (routes?: Parameters<typeof routeFetcher>[0]) => {
  const opened = await openHome(routes);
  await fireEvent.press(opened.screen.getByTestId("tab-booking"));
  return opened;
};

// Owner, 2026-12-26: without an opening date nothing is sold nor booked yet.
describe("while the studio has no opening date", () => {
  beforeEach(() => {
    resetPhonePrompt();
    windowSize(390, 844);
  });
  afterEach(async () => {
    jest.restoreAllMocks();
    await cleanup();
    clearMobileQueryCache();
  });

  it("says «Muy pronto» on Inicio and Planes, although Plans are on show", async () => {
    const { screen } = await openHome();

    expect(await screen.findByRole("button", { name: ask })).toBeOnTheScreen();
    expect(screen.queryByText("Comprar un plan")).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Ver lo que viene" }));
    expect(await screen.findByRole("header", { name: soonTitle })).toBeOnTheScreen();
    expect(screen.queryByText(plan.name)).toBeNull();
  });

  it("does not lead Inicio with a purchase that can no longer be sent", async () => {
    const { screen } = await openHome({
      "/api/v1/purchase-intents/current": () => jsonResponse(intent),
    });

    expect(await screen.findByRole("button", { name: ask })).toBeOnTheScreen();
  });

  it("shows Reservar the way to her first class, and asks for no classes", async () => {
    const { asked, fetcher, screen } = await openReservar();

    const page = within(await screen.findByTestId("first-class-path"));
    expect(page.getByRole("header", { name: "Tu camino a la primera clase" })).toBeOnTheScreen();
    expect(
      page.getAllByTestId("first-class-step").map((step) => step.props.accessibilityLabel),
    ).toEqual([
      "1. Empieza la preventa. Te avisamos en la app.",
      "2. Eliges tu plan. El que va con tu semana.",
      "3. Reservas aquí. El día y la hora que quieras.",
    ]);
    // The steps are told, not tapped: «Avísame» is the one button.
    expect(page.getAllByRole("button")).toHaveLength(1);
    expect(screen.queryByTestId("browse-day-strip")).toBeNull();
    const paths = (fetcher as jest.Mock).mock.calls.map(([path]) => String(path));
    expect(paths.filter((path) => path.startsWith("/api/v1/sessions"))).toEqual([]);

    await fireEvent.press(page.getByRole("button", { name: ask }));
    expect(await page.findByText(askedLine)).toBeOnTheScreen();
    expect(page.queryByRole("button")).toBeNull();
    expect(asked.times).toBe(1);
  });

  it("keeps the path in a column on a tablet", async () => {
    windowSize(1194, 834);
    const { screen } = await openReservar();

    const page = within(await screen.findByTestId("first-class-path"));
    expect(page.getAllByTestId("first-class-step")).toHaveLength(3);
    expect(screen.queryByTestId("split-panels")).toBeNull();
  });

  it("gives the drawings' room to large type", async () => {
    windowSize(390, 844, 1.3);
    const { screen } = await openReservar();

    await screen.findByTestId("first-class-path");
    expect(screen.queryByTestId("first-class-drawing", { includeHiddenElements: true })).toBeNull();
  });

  it("goes back to «Muy pronto» when the date is taken away while she buys", async () => {
    let rules = () => jsonResponse(studioRules);
    const screen = await openPlanDetail(
      routeFetcher({
        ...baseRoutes(0),
        "/api/v1/studio-rules": () => rules(),
        "POST /api/v1/purchase-intents": () => {
          rules = noDate;
          return jsonResponse({ code: "opening_date_not_set" }, 409);
        },
      }),
    );

    await fireEvent.press(screen.getByTestId("plan-continue-to-payment"));

    expect(await screen.findByRole("header", { name: soonTitle })).toBeOnTheScreen();
    expect(screen.queryByTestId("plan-continue-to-payment")).toBeNull();
  });

  // Review: from a tab's first page the pop replaced Inicio, with no way back.
  it("keeps Inicio behind «Muy pronto» when a rejected payment is sent again", async () => {
    const { screen } = await openHome({
      "/api/v1/payments/current": () =>
        jsonResponse({ ...payment, state: "rejected", rejectionReason: "El monto no coincide." }),
      "POST /api/v1/purchase-intents": () => jsonResponse({ code: "opening_date_not_set" }, 409),
    });

    await fireEvent.press(await screen.findByRole("button", { name: "Subir otro comprobante" }));
    expect(await screen.findByRole("header", { name: soonTitle })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: /^(Volver|Inicio)/ }));

    expect(await screen.findByText("Hola, Gilian")).toBeOnTheScreen();
    expect(screen.getByTestId("tab-booking")).toBeOnTheScreen();
  });

  it("leaves «Muy pronto» with a pull on Inicio once there is a date", async () => {
    let rules = noDate;
    const { screen } = await openHome({ "/api/v1/studio-rules": () => rules() });
    expect(await screen.findByRole("button", { name: ask })).toBeOnTheScreen();

    rules = () => jsonResponse(studioRules);
    const { refreshControl } = screen.getByTestId("home-scroll").props as {
      refreshControl: { props: { onRefresh: () => void } };
    };
    await act(async () => refreshControl.props.onRefresh());

    await waitFor(() => expect(screen.queryByRole("button", { name: ask })).toBeNull());
  });
});

describe("with an opening date and every Plan hidden", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("keeps «Muy pronto» on Inicio while Reservar follows the date", async () => {
    const { screen } = await openReservar({
      "/api/v1/studio-rules": () =>
        jsonResponse({
          ...studioRules,
          bookingOpen: false,
          openingDate: "2099-12-07",
          plansFromPriceCentavos: null,
        }),
      "/api/v1/plans": () => jsonResponse([]),
    });

    expect(await screen.findByText("Abrimos el lun 7 dic")).toBeOnTheScreen();
    expect(screen.queryByTestId("first-class-path")).toBeNull();
    await fireEvent.press(screen.getByRole("tab", { name: /^Inicio/ }));
    expect(await screen.findByRole("button", { name: ask })).toBeOnTheScreen();
  });
});
