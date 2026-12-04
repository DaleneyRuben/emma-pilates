import { render } from "@testing-library/react-native";

import { UnconfirmedEmailCard } from "./unconfirmed-email-card";

// C01e2: the aviso is radius 14 with padding 14 and gap 8; «Reenviar correo»
// is the full-width outline at 44 pt with a 14/700 label.
describe("UnconfirmedEmailCard", () => {
  it("draws the C01e2 aviso with the compact outline button", async () => {
    const screen = await render(
      <UnconfirmedEmailCard email="ana@example.com" onResend={jest.fn()} />,
    );

    expect(screen.getByTestId("login-unconfirmed-email")).toHaveStyle({
      backgroundColor: "#FEF6F2",
      borderColor: "#E7CCBF",
      borderRadius: 14,
      gap: 8,
      padding: 14,
    });
    const button = screen.getByRole("button", { name: "Reenviar correo" });
    expect(button).toHaveStyle({ borderRadius: 18, borderWidth: 1.5, minHeight: 44 });
    expect(screen.getByText("Reenviar correo")).toHaveStyle({ fontSize: 14 });
  });
});
