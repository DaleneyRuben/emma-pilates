import { within, cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { assistantRoutes, openLucia } from "../assistant/assistant-fixtures";

jest.setTimeout(20_000);

// Design follow-up 254 § 3 (owner, 2026-11-06): the bar stays while browsing
// (the client file, her reservas) and hides only inside a task (Registrar
// pago, Reservar para…).
describe("Staff tab bar", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("stays on the client file and hides inside Registrar pago", async () => {
    const screen = await openLucia(assistantRoutes());

    expect(screen.getByTestId("tab-clients")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Registrar pago" }));
    await waitFor(() => {
      expect(screen.queryByTestId("tab-clients")).toBeNull();
    });
  });

  // Redesign (rule 5): the open tab's icon sits in a 600 disc; every label is
  // ink, the open one in `pastilla` (700), the others in `pestana` (500), and
  // never shrinks under 12 pt.
  it("puts the open tab in a disc and labels every tab in ink", async () => {
    const screen = await openLucia(assistantRoutes());

    // The file's back control also says «Clientas» (redesign E-C08): read the tab's.
    const open = within(screen.getByTestId("tab-clients")).getByText("Clientas");
    const closed = screen.getByText("Horario");
    expect(open).toHaveStyle({
      color: "#93615D",
      fontFamily: "FiraSans_600SemiBold",
      fontSize: 14,
    });
    expect(screen.getByTestId("open-tab-disc")).not.toHaveStyle({ backgroundColor: "#93615D" });
    expect(closed).toHaveStyle({
      color: "#4A4A4A",
      fontFamily: "FiraSans_500Medium",
      fontSize: 14,
    });
    for (const label of [open, closed]) {
      expect(label.props.adjustsFontSizeToFit).toBeFalsy();
      expect(label.props.numberOfLines).toBe(1);
    }
  });

  it("hides inside Reservar para…", async () => {
    const screen = await openLucia(assistantRoutes());

    await fireEvent.press(screen.getByRole("button", { name: "Reservar clase" }));
    await waitFor(() => {
      expect(screen.queryByTestId("tab-clients")).toBeNull();
    });
  });
});
