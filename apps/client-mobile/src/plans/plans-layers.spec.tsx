import type { PlanDto } from "@pilates/api-contracts";
import {
  clearMobileQueryCache,
  illustrations,
  MobileQueryProvider,
  WideScreens,
} from "@pilates/mobile-core";
import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { Dimensions, StyleSheet } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import { ClientFetcherContext } from "../client-fetcher";
import { jsonResponse, routeFetcher } from "../test-support";
import { PlansScreen } from "./plans-screen";

const mockNavigate = jest.fn();
jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useFocusEffect: jest.fn(),
  useIsFocused: () => true,
  useNavigation: () => ({ goBack: jest.fn(), navigate: mockNavigate, setParams: jest.fn() }),
  useNavigationState: (select: (state: unknown) => unknown) =>
    select({ index: 1, routes: [{ name: "Subscription" }, { name: "Plans" }] }),
}));

const hidden = { includeHiddenElements: true };
const phone = { height: 844, width: 390 };
const sideways = { height: 834, width: 1194 };

type TestInstance = ReturnType<Awaited<ReturnType<typeof render>>["getByTestId"]>;

const plan = (classes: number, more: Partial<PlanDto> = {}) =>
  ({
    id: `plan-${classes}`,
    name: `Paquete de ${classes} clases`,
    classAllowance: classes,
    durationDays: 30,
    durationMonths: 1,
    priceCentavos: classes * 6_000,
    recommendedWeeklyClasses: classes / 4,
    weeklyClassCap: null,
    ...more,
  }) as PlanDto;
const single = plan(1, { name: "Clase suelta", priceCentavos: 8_000 });
const three = [plan(4), plan(8, { badge: "Ideal para empezar" }), plan(12)];

/** What its own and its parents' fades leave of it. */
function opacityOf(element: TestInstance): number {
  let left = 1;
  for (let node: TestInstance | null = element; node !== null; node = node.parent) {
    if (typeof node.type !== "string") continue;
    left *=
      (StyleSheet.flatten(node.props.style) as { opacity?: number } | undefined)?.opacity ?? 1;
  }
  return left;
}

async function open(
  plans: () => unknown,
  window: { fontScale?: number; height: number; width: number } = phone,
) {
  jest.spyOn(Dimensions, "get").mockReturnValue({ fontScale: 1, scale: 2, ...window });
  const fetcher = routeFetcher({
    "/api/v1/clients/current/subscription": () =>
      jsonResponse({ status: "none", subscription: null }),
    // A pending answer keeps the screen loading.
    "/api/v1/plans": plans as () => Response,
  });
  return render(
    <SafeAreaInsetsContext.Provider value={{ bottom: 20, left: 0, right: 0, top: 46 }}>
      <MobileQueryProvider>
        <ClientFetcherContext.Provider value={fetcher}>
          <WideScreens>
            <PlansScreen />
          </WideScreens>
        </ClientFetcherContext.Provider>
      </MobileQueryProvider>
    </SafeAreaInsetsContext.Provider>,
  );
}

// Follow-up 357 (owner 2026-12-24, «capas»): the friend, the big title and one
// layer for each Plan, the Clase suelta always last.
describe("«Elige tu plan» in layers", () => {
  afterEach(async () => {
    jest.restoreAllMocks();
    mockNavigate.mockClear();
    await cleanup();
    clearMobileQueryCache();
  });

  it("piles the Plans in order and ends with the Clase suelta", async () => {
    const screen = await open(() => jsonResponse([single, ...three]));
    await screen.findByTestId("plan-card-plan-4");

    const layers = screen.getAllByTestId(/^plan-card-/);
    expect(layers.map((layer) => layer.props.testID as string)).toEqual([
      "plan-card-plan-4",
      "plan-card-plan-8",
      "plan-card-plan-12",
      "plan-card-plan-1",
    ]);
    ["#FFFDFA", "#DABDB8", "#FFFDFA"].forEach((backgroundColor, place) =>
      expect(layers[place]).toHaveStyle({
        backgroundColor,
        borderTopLeftRadius: 32,
        marginTop: -28,
      }),
    );
    // The last one fades into the ground, so that its sand blob shows.
    expect(layers[3]).toHaveStyle({ borderTopLeftRadius: 32, marginTop: -28 });
    expect(layers[3]).not.toHaveStyle({ backgroundColor: "#FAF7F2" });
    expect(within(layers[3]!).getByTestId("layer-ground-fade", hidden)).toBeOnTheScreen();
    expect(screen.queryByTestId("plans-end")).toBeNull();
    expect(screen.getByRole("header", { name: "Elige tu plan" })).toBeOnTheScreen();
    expect(screen.getByLabelText("Volver a Mi plan")).toBeOnTheScreen();
    // Follow-up 380: the Reformer, on a phone.
    expect(screen.getByTestId("plans-figure", hidden)).toHaveProp("source", illustrations.reformer);
    expect(screen.getByTestId("ground-top-blob", hidden)).toBeOnTheScreen();
    expect(screen.queryByTestId("ground-decoration-rama", hidden)).toBeNull();
    // The offer stands on the sheet that comes over the drawing.
    expect(screen.getByTestId("plans-head")).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderTopLeftRadius: 32,
    });
    expect(within(layers[1]!).getByTestId("layer-gradient", hidden)).toBeOnTheScreen();

    await fireEvent.press(layers[3]!);
    expect(mockNavigate).toHaveBeenCalledWith("PlanDetail", { planId: "plan-1" });
  });

  // Sideways the control stands beside the panel: a strip as wide as the screen took its taps.
  it("keeps the back control as wide as its words", async () => {
    const screen = await open(() => jsonResponse([single, ...three]), sideways);
    await screen.findByTestId("plan-card-plan-4");

    const header = screen.getByTestId("plans-header");
    expect(header).toHaveStyle({ left: 0, position: "absolute" });
    expect(header).not.toHaveStyle({ right: 0 });
    expect(header).not.toHaveStyle({ width: "100%" });
  });

  it.each([
    [phone, 390],
    [{ height: 800, width: 360 }, 360],
    [{ height: 568, width: 320 }, 320],
  ])("fades every word of a pressed Plan at %j", async (window) => {
    const screen = await open(() => jsonResponse([single, ...three]), window);
    const layer = await screen.findByTestId("plan-card-plan-8");
    await fireEvent(layer, "responderGrant", {
      currentTarget: { measure: jest.fn() },
      nativeEvent: { pageX: 0, pageY: 0, timestamp: 0 },
      persist: jest.fn(),
    });
    await waitFor(() => {
      for (const words of ["8 clases", "Bs 480", "Ideal para empezar", "Bs 60 por clase"]) {
        expect(opacityOf(within(layer).getByText(words))).toBeCloseTo(0.7);
      }
    });
    await fireEvent(layer, "responderTerminate", { nativeEvent: {}, persist: jest.fn() });
    await waitFor(() => expect(opacityOf(within(layer).getByText("8 clases"))).toBe(1));
  });

  it("closes the pile with an empty layer when no Clase suelta is sold", async () => {
    const screen = await open(() => jsonResponse(three));

    const end = await screen.findByTestId("plans-end");
    expect(within(end).getByTestId("layer-ground-fade", hidden)).toBeOnTheScreen();
  });

  it("writes in Plomo on every layer, and each badge in white on a pill", async () => {
    const screen = await open(() =>
      jsonResponse([plan(4, { badge: "Primera" }), plan(8, { badge: "Segunda" })]),
    );

    const rose = within(await screen.findByTestId("plan-card-plan-4"));
    expect(rose.getByText("4 clases")).toHaveStyle({ color: "#4A4A4A" });
    expect(rose.getByText("Primera")).toHaveStyle({ color: "#FFFFFF" });
    expect(rose.getByText("Primera").parent).toHaveStyle({ backgroundColor: "#93615D" });
    expect(screen.getByTestId("plan-card-plan-8")).toHaveStyle({ backgroundColor: "#FFFDFA" });
    const white = within(screen.getByTestId("plan-card-plan-8"));
    expect(white.getByText("8 clases")).toHaveStyle({ color: "#4A4A4A" });
    expect(white.getByText("Segunda")).toHaveStyle({ color: "#FFFFFF" });
    expect(white.getByText("Segunda").parent).toHaveStyle({ backgroundColor: "#93615D" });
  });

  it("puts the arrow on the price's line only under 375 points", async () => {
    const wide = await open(() => jsonResponse([plan(4)]));
    const inLine = (card: ReturnType<typeof within>) =>
      card.getByText("4 clases").parent?.children.length;
    expect(inLine(within(await wide.findByTestId("plan-card-plan-4")))).toBe(2);
    await cleanup();
    clearMobileQueryCache();

    const narrow = await open(() => jsonResponse([plan(4)]), { height: 568, width: 320 });
    expect(inLine(within(await narrow.findByTestId("plan-card-plan-4")))).toBe(3);
  });

  it("gives each line its own row with large type", async () => {
    const screen = await open(() => jsonResponse([plan(4)]), { ...phone, fontScale: 1.3 });

    const card = within(await screen.findByTestId("plan-card-plan-4"));
    expect(card.getByText("4 clases").parent).toHaveStyle({ alignItems: "flex-start" });
    expect(card.getByText("4 clases").parent).toBe(card.getByText("Bs 60 por clase").parent);
  });

  it("breaks the offer at its dot on a 320 pt phone, and still reads it whole", async () => {
    const screen = await open(() => jsonResponse([plan(4, { listPriceCentavos: 29_000 })]), {
      height: 568,
      width: 320,
    });

    const offer = await screen.findByTestId("plans-launch-banner");
    expect(offer).toHaveTextContent("Oferta por tiempo limitado 15 % en tu plan");
    expect(offer).toHaveProp("accessibilityLabel", "Oferta por tiempo limitado · 15 % en tu plan");
  });

  it("keeps the drawing still and scrolls a panel on a tablet held sideways", async () => {
    const screen = await open(() => jsonResponse(three), sideways);

    const panel = await screen.findByTestId("plans-panel");
    expect(panel).toHaveStyle({ left: 590 });
    expect(await within(panel).findByTestId("plan-card-plan-4")).toHaveStyle({
      borderTopLeftRadius: 40,
      marginTop: -36,
      minHeight: 150,
    });
    expect(within(panel).queryByTestId("plans-title")).toBeNull();
  });

  it("draws the title and three layers while it loads", async () => {
    const screen = await open(() => new Promise<Response>(() => undefined));

    expect(screen.getByRole("progressbar", { name: "Cargando planes" })).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Elige tu plan" })).toBeOnTheScreen();
    const rows = screen.getAllByTestId("plans-loading-row");
    expect(rows).toHaveLength(3);
    ["#FFFDFA", "#DABDB8", "#FFFDFA"].forEach((backgroundColor, place) =>
      expect(rows[place]).toHaveStyle({ backgroundColor }),
    );
  });

  it("keeps the drawing, the title and the sheet when the Plans fail to load", async () => {
    const screen = await open(() => jsonResponse({}, 500));

    expect(await screen.findByText("No pudimos cargar los planes.")).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Elige tu plan" })).toBeOnTheScreen();
    expect(screen.getByTestId("plans-figure", hidden)).toBeOnTheScreen();
    const sheet = StyleSheet.flatten(screen.getByTestId("plans-sheet").props.style) as {
      minHeight: number;
    };
    expect(sheet.minHeight).toBeCloseTo(844 - 318, -1);
  });
});
