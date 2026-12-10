import { fireEvent, render, within } from "@testing-library/react-native";

import { ConfirmationSheet } from "./confirmation-sheet";
import { textVariants } from "./type-scale";
import { Text } from "./text";
import { rosa } from "./tokens";

// UX-002: the bottom confirmation sheet 05, 15, S14, S15, S17, S23 and S24 draw,
// in place of the native Alert.alert dialogs.
describe("ConfirmationSheet", () => {
  const renderSheet = (props: Partial<Parameters<typeof ConfirmationSheet>[0]> = {}) =>
    render(
      <ConfirmationSheet
        confirmLabel="Cerrar sesión"
        confirmTestID="logout-confirm"
        note="Vuelves al inicio de sesión y tendrás que entrar de nuevo con tu correo y contraseña."
        onConfirm={jest.fn()}
        onDismiss={jest.fn()}
        testID="logout-sheet"
        title="¿Cerrar sesión?"
        visible
        {...props}
      />,
    );

  // FIX-089: the destructive confirmation takes the secondary look, never red.
  it("draws the question title, the note and the outlined destructive action, with the X and no link", async () => {
    const screen = await renderSheet();

    const sheet = within(screen.getByTestId("logout-sheet"));
    expect(sheet.getByRole("header", { name: "¿Cerrar sesión?" })).toHaveStyle(
      textVariants["titulo-bloque"],
    );
    expect(
      sheet.getByText(
        "Vuelves al inicio de sesión y tendrás que entrar de nuevo con tu correo y contraseña.",
      ),
    ).toBeOnTheScreen();
    const confirm = sheet.getByTestId("logout-confirm");
    expect(confirm).toBe(sheet.getByRole("button", { name: "Cerrar sesión" }));
    expect(confirm).toHaveStyle({ backgroundColor: "#FFFBFB", borderColor: "#A04640" });
    expect(sheet.getByText("Cerrar sesión")).toHaveStyle({ color: "#A04640" });
    expect(sheet.getByRole("button", { name: "Cerrar" })).toBeOnTheScreen();
    expect(sheet.getAllByRole("button")).toHaveLength(2);
    expect(sheet.queryByText("Volver")).toBeNull();
  });

  // Design principles §6: every board's grabber is 36×5, rosa 300, radius 3.
  it("opens with the boards' 36×5 rosa 300 grabber", async () => {
    const screen = await renderSheet();

    expect(within(screen.getByTestId("logout-sheet")).getByTestId("sheet-grabber")).toHaveStyle({
      backgroundColor: rosa[300],
      borderRadius: 3,
      height: 5,
      width: 36,
    });
  });

  it("draws the solid primary action for a non-destructive confirmation", async () => {
    const screen = await renderSheet({
      confirmLabel: "Ver como Emma",
      title: "¿Ver la app como Emma Vargas?",
      tone: "primary",
    });

    expect(screen.getByRole("button", { name: "Ver como Emma" })).toHaveStyle({
      backgroundColor: "#93615D",
    });
  });

  it("calls onConfirm from its button and onDismiss from the X, the scrim and the hardware back", async () => {
    const onConfirm = jest.fn();
    const onDismiss = jest.fn();
    const screen = await renderSheet({ onConfirm, onDismiss });

    await fireEvent.press(screen.getByRole("button", { name: "Cerrar sesión" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar" }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByTestId("sheet-scrim"));
    expect(onDismiss).toHaveBeenCalledTimes(2);
    fireEvent(screen.getByTestId("logout-sheet-modal"), "requestClose");
    expect(onDismiss).toHaveBeenCalledTimes(3);
  });

  it("keeps the confirming button busy and the X locked while the request runs", async () => {
    const onConfirm = jest.fn();
    const onDismiss = jest.fn();
    const screen = await renderSheet({ busy: true, onConfirm, onDismiss });

    const confirm = screen.getByRole("button", { name: "Cerrar sesión" });
    expect(confirm).toBeBusy();
    await fireEvent.press(confirm);
    expect(onConfirm).not.toHaveBeenCalled();
    const close = screen.getByRole("button", { name: "Cerrar" });
    expect(close).toBeDisabled();
    await fireEvent.press(close);
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it("renders nothing while hidden and extra lines between the title and the note", async () => {
    const hidden = await renderSheet({ visible: false });
    expect(hidden.queryByText("¿Cerrar sesión?")).toBeNull();

    const screen = await renderSheet({
      children: <Text variant="cuerpo">Reformer · jueves 20</Text>,
    });
    expect(screen.getByText("Reformer · jueves 20")).toBeOnTheScreen();
  });

  it("leaves the note out when the facts are rows (C05c)", async () => {
    const screen = await renderSheet({
      children: <Text variant="cuerpo">La clase vuelve a tu plan</Text>,
      note: undefined,
    });

    expect(screen.getByText("La clase vuelve a tu plan")).toBeOnTheScreen();
    expect(screen.queryAllByText("")).toHaveLength(0);
  });

  // Walkthrough finding 113: S28's sheet adds «Marcar contactada» under its action.
  it("draws an outlined second action under the main one", async () => {
    const onSecondary = jest.fn();
    const screen = await renderSheet({
      secondaryAction: { label: "Marcar contactada", onPress: onSecondary },
    });

    const second = screen.getByRole("button", { name: "Marcar contactada" });
    await fireEvent.press(second);
    expect(onSecondary).toHaveBeenCalledTimes(1);
  });

  it("leaves the second action out unless given", async () => {
    const screen = await renderSheet();

    expect(screen.queryByRole("button", { name: "Marcar contactada" })).toBeNull();
  });

  it("locks the main action and the way back while the second action runs", async () => {
    const onDismiss = jest.fn();
    const screen = await renderSheet({
      onDismiss,
      secondaryAction: { busy: true, label: "Marcar contactada", onPress: jest.fn() },
    });

    expect(screen.getByRole("button", { name: "Cerrar sesión" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cerrar" })).toBeDisabled();
    await fireEvent(screen.getByTestId("logout-sheet-modal"), "requestClose");
    expect(onDismiss).not.toHaveBeenCalled();
  });

  // C17e: the action waits for the NIT or CI and says so as its own label.
  it("writes the confirming action's disabled reason as its label", async () => {
    const screen = await renderSheet({ confirmDisabledReason: "Completa el NIT o CI" });

    const confirm = screen.getByTestId("logout-confirm");
    expect(confirm).toBeDisabled();
    expect(within(confirm).getByText("Completa el NIT o CI")).toBeOnTheScreen();
    expect(screen.getAllByText("Completa el NIT o CI")).toHaveLength(1);
  });
});
