import { render } from "@testing-library/react-native";

import { ClientAvatar } from "./client-avatar";

// Audit row 13 (C18, C22, 18T): the Perfil discs draw her initials in the serif,
// from 30 px up, and in Fira Sans below (follow-up 370).
describe("ClientAvatar initials", () => {
  it.each([
    [96, 38, "Oranienbaum_400Regular"],
    [84, 38, "Oranienbaum_400Regular"],
    [68, 20, "FiraSans_600SemiBold"],
  ])("draws a %i pt disc's initials", async (size, fontSize, fontFamily) => {
    const screen = await render(<ClientAvatar name="Gilian Tejada" photoUri={null} size={size} />);

    expect(screen.getByText("GT")).toHaveStyle({ fontSize });
    expect(screen.getByText("GT")).toHaveStyle({ fontFamily });
  });

  it("keeps the home's 44 pt disc in Work Sans", async () => {
    const screen = await render(<ClientAvatar name="Gilian Tejada" photoUri={null} size={44} />);

    expect(screen.getByText("GT")).toHaveStyle({ fontSize: 16 });
  });
});
