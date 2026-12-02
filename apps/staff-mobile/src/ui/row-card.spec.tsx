import { Text } from "@pilates/mobile-core";
import { render, within } from "@testing-library/react-native";

import { RowCard } from "./card-pieces";

// Redesign (kit `sec` and `rows`): a group's title stands above its white card
// in Lora 18, never inside it as an uppercase label.
describe("RowCard", () => {
  it("puts its label above the card as the group's title", async () => {
    const screen = await render(
      <RowCard label="Hoy · 4 clases" labelEnd="4" testID="day">
        <Text variant="cuerpo">08:00 Mat Pilates</Text>
        <Text variant="cuerpo">09:00 Reformer Pilates</Text>
      </RowCard>,
    );

    const title = screen.getByRole("header", { name: "Hoy · 4 clases" });
    expect(title).toHaveStyle({ fontFamily: "Lora_500Medium", fontSize: 18 });
    expect(within(screen.getByTestId("day")).queryByText("Hoy · 4 clases")).toBeNull();
    expect(screen.getByText("4")).toBeOnTheScreen();
  });

  it("draws only the card without a label", async () => {
    const screen = await render(
      <RowCard testID="plain">
        <Text variant="cuerpo">Facturas por subir</Text>
      </RowCard>,
    );

    expect(screen.queryByRole("header")).toBeNull();
    expect(screen.getByTestId("plain")).toBeOnTheScreen();
  });
});
