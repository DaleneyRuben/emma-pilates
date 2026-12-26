import { render } from "@testing-library/react-native";
import { Text } from "@pilates/mobile-core";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import { ActionBlock, bodyScroll } from "./card-pieces";

// «pie-de-accion» of the 1.7.0 boards (audit 2-105): the primary, then at most
// one secondary 8 below, 14 under the content; D04's «pie de acción» pins
// it on rosa 50 with a rubor rule on top.
describe("ActionBlock", () => {
  it("ends the content 14 below it with 8 between its actions", async () => {
    const screen = await render(
      <ActionBlock testID="actions">
        <Text variant="boton">Tomar asistencia</Text>
        <Text variant="boton">Reportar una falla de equipo</Text>
      </ActionBlock>,
    );

    // The body's 10 between blocks plus 4 make the 14 above the actions.
    expect(bodyScroll.content).toMatchObject({ gap: 10 });
    expect(screen.getByTestId("actions")).toHaveStyle({ gap: 8, marginTop: 4 });
    expect(bodyScroll.end).toMatchObject({ gap: 8, marginTop: 4 });
  });

  it("pins the actions in a «pie de acción» on rosa 50", async () => {
    const screen = await render(
      <ActionBlock pinned testID="actions">
        <Text variant="boton">Confirmar pago</Text>
        <Text variant="boton">Rechazar</Text>
      </ActionBlock>,
    );

    expect(screen.getByTestId("actions")).toHaveStyle({
      backgroundColor: "#FAF7F2",
      borderTopColor: "#DABDB8",
      borderTopWidth: 1,
      gap: 8,
      paddingHorizontal: 16,
      paddingTop: 12,
    });
  });

  // E-D04: the panel reaches both sides and the foot of the screen, over the
  // screen's 16 of padding and its safe area, so its actions are as wide as the rows.
  it("reaches the sides and the foot of its screen when pinned", async () => {
    const screen = await render(
      <SafeAreaInsetsContext.Provider value={{ bottom: 34, left: 0, right: 0, top: 47 }}>
        <ActionBlock pinned testID="actions">
          <Text variant="boton">Confirmar pago</Text>
        </ActionBlock>
      </SafeAreaInsetsContext.Provider>,
    );

    expect(screen.getByTestId("actions")).toHaveStyle({
      marginBottom: -50,
      marginHorizontal: -16,
      paddingBottom: 34,
    });
  });
});
