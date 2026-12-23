import { render } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ImpersonationBanner } from "./impersonation-banner";

const metrics = {
  frame: { x: 0, y: 0, width: 402, height: 874 },
  insets: { top: 54, right: 0, bottom: 34, left: 0 },
};

const mockStyles: string[] = [];
jest.mock("expo-status-bar", () => ({
  StatusBar: ({ style }: { style: string }) => {
    mockStyles.push(style);
    return null;
  },
}));

// Audit SD-13 (E-D25): «Salir» is the board's 44 pt outlined button, 18 pt aside.
describe("ImpersonationBanner", () => {
  it("draws «Salir» 44 pt tall with 18 pt sides", async () => {
    const screen = await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <ImpersonationBanner
          impersonation={{
            id: "impersonation-1",
            staffMemberId: "staff-2",
            staffMemberName: "Diego Rojas",
            role: "trainer",
            gender: "male",
            expiresAt: new Date(Date.now() + 20 * 60_000).toISOString(),
          }}
          onExit={jest.fn()}
          onExpire={jest.fn()}
        />
      </SafeAreaProvider>,
    );

    expect(screen.getByTestId("impersonation-exit")).toHaveStyle({
      borderColor: "#FFFDFA",
      borderWidth: 1.5,
      minHeight: 44,
      paddingHorizontal: 18,
    });
    // The strip is Rosa profundo behind the clock, as the offline one.
    expect(new Set(mockStyles)).toEqual(new Set(["light"]));
    await screen.unmount();
  });
});
