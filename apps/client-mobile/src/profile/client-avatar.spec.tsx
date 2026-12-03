import { render } from "@testing-library/react-native";

import { ClientAvatar } from "./client-avatar";

// Audit row 13 (C18, C22, 18T): the Perfil discs draw her initials in Lora.
describe("ClientAvatar initials", () => {
  it.each([
    [96, 34],
    [68, 24],
  ])("draws a %i pt disc's initials in Lora", async (size, fontSize) => {
    const screen = await render(<ClientAvatar name="Gilian Tejada" photoUri={null} size={size} />);

    expect(screen.getByText("GT")).toHaveStyle({ fontSize });
    expect(screen.getByText("GT")).toHaveStyle({ fontFamily: "Lora_500Medium" });
  });

  it("keeps the home's 44 pt disc in Work Sans", async () => {
    const screen = await render(<ClientAvatar name="Gilian Tejada" photoUri={null} size={44} />);

    expect(screen.getByText("GT")).toHaveStyle({ fontSize: 19 });
  });
});
