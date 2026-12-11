import { render } from "@testing-library/react-native";
import { Text } from "@pilates/mobile-core";

import { ActionBlock, bodyScroll } from "./card-pieces";

// Redesign round 2 (action block §6): the primary, then at most one secondary
// 12 below, never more than 24 under the content; D04's «pie de acción» pins
// it on rosa 50 with a rubor rule on top.
describe("ActionBlock", () => {
  it("ends the content 24 below it with 12 between its actions", async () => {
    const screen = await render(
      <ActionBlock testID="actions">
        <Text variant="boton">Tomar asistencia</Text>
        <Text variant="boton">Reportar una falla de equipo</Text>
      </ActionBlock>,
    );

    // The body's 10 between blocks plus 14 make the 24 above the actions.
    expect(bodyScroll.content).toMatchObject({ gap: 10 });
    expect(screen.getByTestId("actions")).toHaveStyle({ gap: 12, marginTop: 14 });
    expect(bodyScroll.end).toMatchObject({ gap: 12, marginTop: 14 });
  });

  it("pins the actions in a «pie de acción» on rosa 50", async () => {
    const screen = await render(
      <ActionBlock pinned testID="actions">
        <Text variant="boton">Confirmar pago</Text>
        <Text variant="boton">Rechazar</Text>
      </ActionBlock>,
    );

    expect(screen.getByTestId("actions")).toHaveStyle({
      backgroundColor: "#FEF6F2",
      borderTopColor: "#F9E7DF",
      borderTopWidth: 1,
      gap: 8,
      paddingHorizontal: 16,
      paddingTop: 12,
    });
  });
});
