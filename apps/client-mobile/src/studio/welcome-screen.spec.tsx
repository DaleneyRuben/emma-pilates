import { fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache, MobileQueryProvider, WideScreens } from "@pilates/mobile-core";
import { Dimensions } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ClientFetcherContext } from "../client-fetcher";
import { jsonResponse, routeFetcher, studioRules } from "../test-support";
import { WelcomeScreen } from "./welcome-screen";

const insets = { bottom: 34, left: 0, right: 0, top: 46 };
const hidden = { includeHiddenElements: true };

const guest = {
  status: "active",
  subscription: {
    id: "subscription-guest",
    planName: "Pase de invitada",
    originalClassAllowance: 1,
    remainingClassAllowance: 1,
    startsOn: "2026-10-07",
    endsOn: "2026-11-05",
    guestPass: { usedClassStartsAt: null },
  },
};

async function open({
  firstName = "Gilian" as string | null,
  rules = true,
  view = { status: "none", subscription: null } as unknown,
} = {}) {
  const onRules = jest.fn();
  const onStart = jest.fn();
  const fetcher = routeFetcher({
    "/api/v1/clients/current/subscription": () => jsonResponse(view),
    "/api/v1/studio-rules": () =>
      rules ? jsonResponse(studioRules) : jsonResponse({ code: "unavailable" }, 503),
  });
  const { height, width } = Dimensions.get("window");
  const screen = await render(
    <SafeAreaProvider initialMetrics={{ frame: { height, width, x: 0, y: 0 }, insets }}>
      <MobileQueryProvider>
        <ClientFetcherContext.Provider value={fetcher}>
          <WideScreens>
            <WelcomeScreen firstName={firstName} onRules={onRules} onStart={onStart} />
          </WideScreens>
        </ClientFetcherContext.Provider>
      </MobileQueryProvider>
    </SafeAreaProvider>,
  );
  return { onRules, onStart, screen };
}

const window = (width: number, height: number, fontScale = 1) =>
  jest.spyOn(Dimensions, "get").mockReturnValue({ fontScale, height, scale: 2, width });

// 6C (owner, 2026-12-24): a path of steps, from the first thing to do to the last.
describe("the welcome's path", () => {
  beforeEach(() => window(390, 844));
  afterEach(() => {
    jest.restoreAllMocks();
    clearMobileQueryCache();
  });

  it("greets her and goes through three drawn steps", async () => {
    const { screen } = await open();

    expect(screen.getByText("Hola, Gilian")).toBeOnTheScreen();
    expect(
      screen.getByRole("header", { name: "Bienvenida a Emma Pilates Studio" }),
    ).toBeOnTheScreen();
    await waitFor(() => expect(screen.getAllByTestId("welcome-step")).toHaveLength(3));
    // One stop each for a screen reader.
    expect(
      screen.getAllByTestId("welcome-step").map((step) => step.props.accessibilityLabel as string),
    ).toEqual([
      "Trae medias antideslizantes. Son obligatorias.",
      "Llega 5 a 10 minutos antes. Hay 10 minutos de tolerancia.",
      "Cancela hasta 2 h 30 antes. Así la clase vuelve a tu plan.",
    ]);
    for (const drawing of ["socks", "clock", "calendar"]) {
      expect(screen.queryByTestId(`welcome-${drawing}`)).toBeNull();
      expect(screen.getByTestId(`welcome-${drawing}`, hidden)).toBeTruthy();
    }
  });

  it("tells a guest she can book another class", async () => {
    const { screen } = await open({ view: guest });

    await waitFor(() =>
      expect(screen.getByText("Así podrás reservar otra clase.")).toBeOnTheScreen(),
    );
    expect(screen.queryByText(/pase|tu plan/)).toBeNull();
  });

  it("goes through two steps while the time to cancel is unknown", async () => {
    const { screen } = await open({ rules: false });

    expect(screen.getAllByTestId("welcome-step")).toHaveLength(2);
    expect(screen.queryByText(/Cancela/)).toBeNull();
  });

  it("keeps only the title without her name", async () => {
    const { screen } = await open({ firstName: null });

    expect(screen.queryByText(/Hola/)).toBeNull();
    expect(screen.getByText("Bienvenida a Emma Pilates Studio")).toBeOnTheScreen();
  });

  it("starts, or opens how the studio works", async () => {
    const { onRules, onStart, screen } = await open();

    await fireEvent.press(screen.getByRole("button", { name: "Empezar" }));
    await fireEvent.press(screen.getByRole("button", { name: "Ver cómo funciona el estudio" }));

    expect(onStart).toHaveBeenCalledTimes(1);
    expect(onRules).toHaveBeenCalledTimes(1);
  });

  it("writes the steps under their discs on a tablet on its side", async () => {
    window(1194, 834);
    const { screen } = await open();

    const [first] = screen.getAllByTestId("welcome-step");
    expect(first).toHaveStyle({ width: 280 });
    expect(within(first!).getByText("Trae medias antideslizantes")).toHaveStyle({
      textAlign: "center",
    });
  });
});
