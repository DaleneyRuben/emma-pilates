import { cleanup, render } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../App";
import { baseRoutes } from "./payments/purchase-test-support";
import { createClientRuntime, routeFetcher } from "./test-support";

jest.setTimeout(20_000);

const mockStyles: string[] = [];
jest.mock("expo-status-bar", () => ({
  StatusBar: ({ style }: { style: string }) => {
    mockStyles.push(style);
    return null;
  },
}));

// 2026-12-23: with Android's dark theme «auto» drew a white clock on the cream.
it("keeps the clock dark over the app's light screens, whatever the phone's theme", async () => {
  const screen = await render(<App runtime={createClientRuntime(routeFetcher(baseRoutes(0)))} />);
  await screen.findByText("Accesos rápidos", undefined, { timeout: 10_000 });

  expect(new Set(mockStyles)).toEqual(new Set(["dark"]));
  await cleanup();
  clearMobileQueryCache();
});
