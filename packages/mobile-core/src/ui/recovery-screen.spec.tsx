import { fireEvent, render } from "@testing-library/react-native";

import { RecoveryCopyProvider, RecoveryScreen } from "./recovery-screen";
import { textVariants } from "./type-scale";

const hidden = { includeHiddenElements: true };

// C02z (client) and E-A13a (staff): «Algo salió mal» stands in the middle of
// the screen, the alert on a 64 pt white disc, the Lora title, the sentence,
// and «Reintentar» as the solid button across the block.
describe("RecoveryScreen", () => {
  it("centres the block and draws the alert on the rose disc", async () => {
    const screen = await render(<RecoveryScreen onRetry={() => undefined} />);

    expect(screen.getByTestId("recovery-screen")).toHaveStyle({
      flex: 1,
      justifyContent: "center",
    });
    expect(screen.getByTestId("recovery-screen-disc", hidden)).toHaveStyle({
      backgroundColor: "#EFE1DD",
      height: 64,
      width: 64,
    });
    const icon = screen.getByTestId("recovery-screen-icon-alert", hidden);
    expect(icon).toHaveProp("width", 30);
    expect(screen.getByText("Algo salió mal")).toHaveStyle(textVariants["titulo-seccion"]);
  });

  it("stretches the solid «Reintentar» across the block, 8 under the sentence", async () => {
    const onRetry = jest.fn();
    const screen = await render(<RecoveryScreen onRetry={onRetry} />);

    expect(screen.getByTestId("recovery-screen-actions")).toHaveStyle({
      alignSelf: "center",
      marginTop: 8,
      width: "100%",
    });
    const retry = screen.getByRole("button", { name: "Reintentar" });
    expect(retry).toHaveStyle({ backgroundColor: "#93615D" });
    await fireEvent.press(retry);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  // E-A13a (staff, the default) and C02z (client): one sentence per app, in Destructivo.
  it("says the staff sentence in Destructivo by default", async () => {
    const screen = await render(<RecoveryScreen onRetry={() => undefined} />);

    expect(screen.getByText("No pudimos mostrar esta pantalla.")).toHaveStyle({
      color: "#A04640",
    });
  });

  it("says the client app's longer sentence inside its provider", async () => {
    const screen = await render(
      <RecoveryCopyProvider app="client">
        <RecoveryScreen onRetry={() => undefined} />
      </RecoveryCopyProvider>,
    );

    expect(
      screen.getByText(
        "No pudimos mostrar esta pantalla. Si vuelve a pasar, cierra y abre la app.",
      ),
    ).toHaveStyle({ color: "#A04640" });
  });
});
