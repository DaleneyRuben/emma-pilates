import { act, fireEvent, render } from "@testing-library/react-native";
import { onlineManager } from "@tanstack/react-query";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";

import { MobileQueryProvider } from "./provider";
import { Text } from "../ui/text";

const banner = "Sin conexión. Mostrando lo último guardado.";

// Walkthrough n.º 71: the app nests a signed-in provider inside the app-wide
// one; offline, the screen showed the banner twice, the top one behind the
// clock.
describe("the offline banner", () => {
  afterEach(async () => {
    await act(async () => onlineManager.setOnline(true));
  });

  it("shows once, inside the top safe area, under nested providers", async () => {
    const screen = await render(
      <MobileQueryProvider>
        <MobileQueryProvider>
          <Text variant="cuerpo">Inicio</Text>
        </MobileQueryProvider>
      </MobileQueryProvider>,
    );

    await act(async () => onlineManager.setOnline(false));

    expect(screen.getAllByText(banner)).toHaveLength(1);
    let area = screen.getByText(banner).parent;
    while (area !== null && area.props.edges === undefined) area = area.parent;
    expect(area?.props.edges).toMatchObject({ top: "additive", bottom: "off" });
  });

  // UI audit, CLI-062: the strip takes the phone's top bar, so what stands under it has none of its own.
  it("leaves the screens under it to measure their own safe areas", async () => {
    const metrics = {
      frame: { height: 874, width: 402, x: 0, y: 0 },
      insets: { bottom: 34, left: 0, right: 0, top: 62 },
    };
    const Top = () => <Text variant="cuerpo">{`arriba ${useSafeAreaInsets().top}`}</Text>;
    const screen = await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <MobileQueryProvider>
          <MobileQueryProvider>
            <Top />
          </MobileQueryProvider>
        </MobileQueryProvider>
      </SafeAreaProvider>,
    );
    expect(screen.getByText("arriba 62")).toBeOnTheScreen();

    let area = screen.getByText("arriba 62").parent;
    while (area !== null && area.props.onInsetsChange === undefined) area = area.parent;
    await fireEvent(area!, "insetsChange", {
      nativeEvent: { ...metrics, insets: { ...metrics.insets, top: 0 } },
    });

    expect(screen.getByText("arriba 0")).toBeOnTheScreen();
  });
});
