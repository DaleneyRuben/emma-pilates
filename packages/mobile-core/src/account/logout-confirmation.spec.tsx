import { act, fireEvent, render, waitFor, within } from "@testing-library/react-native";

import { LogoutConfirmationSheet } from "./logout-confirmation";

// UX-002: «¿Cerrar sesión?» is the design's confirmation sheet, not a native alert.
describe("LogoutConfirmationSheet", () => {
  it("asks before logging out and only logs out on confirmation", async () => {
    const logout = jest.fn().mockResolvedValue(undefined);
    const onDismiss = jest.fn();
    const screen = await render(
      <LogoutConfirmationSheet logout={logout} onDismiss={onDismiss} visible />,
    );

    const sheet = within(screen.getByTestId("logout-sheet"));
    expect(sheet.getByText("¿Cerrar sesión?")).toBeOnTheScreen();
    // C18l, E-F04: the question and the action, no note and no «Cancelar».
    expect(sheet.queryByText(/Vuelves al inicio de sesión/)).toBeNull();
    expect(sheet.queryByText("Cancelar")).toBeNull();
    await fireEvent.press(sheet.getByRole("button", { name: "Cerrar" }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(logout).not.toHaveBeenCalled();

    await fireEvent.press(sheet.getByTestId("logout-confirm"));
    expect(logout).toHaveBeenCalledTimes(1);
  });

  // Owner decision 10 (2026-12-01): the confirm button is an outline in
  // Destructivo, never filled; the X closes the sheet.
  it("outlines «Cerrar sesión» in Destructivo", async () => {
    const screen = await render(
      <LogoutConfirmationSheet logout={jest.fn()} onDismiss={jest.fn()} visible />,
    );

    expect(screen.getByTestId("logout-confirm")).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderColor: "#A04640",
    });
    const sheet = within(screen.getByTestId("logout-sheet"));
    expect(sheet.getByText("Sí, cerrar sesión")).toHaveStyle({ color: "#A04640" });
  });

  it("keeps «Cerrar sesión» busy while the logout runs", async () => {
    let finish: () => void = () => undefined;
    const logout = jest.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const screen = await render(
      <LogoutConfirmationSheet logout={logout} onDismiss={jest.fn()} visible />,
    );

    await fireEvent.press(screen.getByTestId("logout-confirm"));
    expect(screen.getByTestId("logout-confirm")).toBeBusy();

    await act(async () => finish());
    await waitFor(() => expect(screen.getByTestId("logout-confirm")).not.toBeBusy());
  });

  it("renders nothing while hidden", async () => {
    const screen = await render(
      <LogoutConfirmationSheet logout={jest.fn()} onDismiss={jest.fn()} visible={false} />,
    );

    expect(screen.queryByText("¿Cerrar sesión?")).toBeNull();
  });
});
