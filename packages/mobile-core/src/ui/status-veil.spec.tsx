import { fireEvent, render } from "@testing-library/react-native";

import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import { FormScrollView } from "./form-scroll-view";
import { BandScrollView, Screen } from "./screen";
import { Text } from "./text";
import { colors } from "./tokens";

const insets = { bottom: 34, left: 0, right: 0, top: 54 };

async function renderForm() {
  return render(
    <SafeAreaInsetsContext.Provider value={insets}>
      <Screen>
        <FormScrollView band testID="form">
          <Text variant="cuerpo">Crea tu cuenta</Text>
        </FormScrollView>
      </Screen>
    </SafeAreaInsetsContext.Provider>,
  );
}

// Audit row 16 (rule 4): a long form's fields never pass under the status bar.
describe("the status bar veil over a scrolled form", () => {
  it("leaves the ground showing at rest", async () => {
    const screen = await renderForm();

    expect(screen.queryByTestId("status-veil")).toBeNull();
  });

  it("covers the status bar in the ground's colour once the form moves", async () => {
    const screen = await renderForm();

    await fireEvent.scroll(screen.getByTestId("form-scroll"), {
      nativeEvent: { contentOffset: { x: 0, y: 120 } },
    });

    expect(screen.getByTestId("status-veil")).toHaveStyle({
      backgroundColor: colors.surface,
      height: 54,
      position: "absolute",
      top: -70,
    });
  });
});

// The client's Inicio: its greeting scrolls with the page, so it needs the veil too.
describe("the status bar veil over Inicio", () => {
  it("covers the status bar from the screen's corner once the page moves", async () => {
    const screen = await render(
      <SafeAreaInsetsContext.Provider value={insets}>
        <Screen>
          <BandScrollView testID="home">
            <Text variant="cuerpo">Hola, Gilian</Text>
          </BandScrollView>
        </Screen>
      </SafeAreaInsetsContext.Provider>,
    );
    expect(screen.queryByTestId("status-veil")).toBeNull();

    await fireEvent.scroll(screen.getByTestId("home"), {
      nativeEvent: { contentOffset: { x: 0, y: 120 } },
    });

    expect(screen.getByTestId("status-veil")).toHaveStyle({
      backgroundColor: colors.surface,
      height: 54,
      left: 0,
      top: 0,
    });
  });
});
