import { act, render } from "@testing-library/react-native";
import { onlineManager } from "@tanstack/react-query";

import { clearMobileQueryCache, MobileQueryProvider } from "../query/provider";
import { FullScreenImage } from "./full-screen-image";
import { OfflineBanner, useOwnOfflineNotice } from "./offline-banner";
import { Text } from "./text";

const mockStyles: string[] = [];
jest.mock("expo-status-bar", () => ({
  StatusBar: ({ style }: { style: string }) => {
    const { useEffect } = jest.requireActual<typeof import("react")>("react");
    useEffect(() => {
      mockStyles.push(style);
      return () => {
        // As React Native does: each one takes away its own entry.
        mockStyles.splice(mockStyles.lastIndexOf(style), 1);
      };
    }, [style]);
    return null;
  },
}));

function Inicio() {
  useOwnOfflineNotice(true);
  return <Text variant="cuerpo">Inicio</Text>;
}

// Owner, 2026-12-22: the strip is Rosa profundo behind the clock, which was black on it.
describe("the clock over the offline strip", () => {
  afterEach(async () => {
    await act(async () => onlineManager.setOnline(true));
    clearMobileQueryCache();
  });

  it("is light while the strip shows and as before once it goes", async () => {
    await render(
      <MobileQueryProvider>
        <OfflineBanner />
      </MobileQueryProvider>,
    );
    expect(mockStyles).toEqual([]);

    await act(async () => onlineManager.setOnline(false));
    expect(new Set(mockStyles)).toEqual(new Set(["light"]));

    await act(async () => onlineManager.setOnline(true));
    expect(mockStyles).toEqual([]);
  });

  it("stays dark when Inicio says it itself, with no strip behind the clock", async () => {
    await render(
      <MobileQueryProvider>
        <Inicio />
      </MobileQueryProvider>,
    );

    await act(async () => onlineManager.setOnline(false));
    expect(mockStyles).toEqual([]);
  });

  // The viewers' white and rosa 50 pages cover the strip, before or after it shows.
  it.each(["before", "after"])("is dark over a light image opened %s the strip", async (order) => {
    const tree = (visible: boolean) => (
      <MobileQueryProvider>
        <OfflineBanner />
        <FullScreenImage
          label="QR del estudio"
          onClose={() => undefined}
          tone="light"
          uri="data:image/png;base64,AA=="
          visible={visible}
        />
      </MobileQueryProvider>
    );
    const screen = await render(tree(order === "before"));
    await act(async () => onlineManager.setOnline(false));
    await screen.rerender(tree(true));
    expect(new Set(mockStyles)).toEqual(new Set(["dark"]));

    await screen.rerender(tree(false));
    expect(new Set(mockStyles)).toEqual(new Set(["light"]));
  });
});
