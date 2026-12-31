import { fireEvent, render } from "@testing-library/react-native";

import { UnconfirmedEmailStrip } from "./unconfirmed-email-strip";

// V03-30, option C: one line for who is new, with «Reenviar» at its right. It
// never says an email went out: whoever already had an account got none.
describe("UnconfirmedEmailStrip", () => {
  it("draws the line and its link on one strip", async () => {
    const onResend = jest.fn();
    const screen = await render(<UnconfirmedEmailStrip onResend={onResend} />);

    expect(screen.getByTestId("login-unconfirmed-email")).toHaveStyle({
      alignItems: "center",
      backgroundColor: "#FAF7F2",
      borderRadius: 14,
      flexDirection: "row",
    });
    // The words take what the link leaves, and wrap when the text is large.
    expect(screen.getByRole("alert")).toHaveTextContent("¿Cuenta nueva? Confirma tu correo.");
    expect(screen.getByRole("alert")).toHaveStyle({ flex: 1, fontSize: 14 });

    const link = screen.getByRole("button", { name: "Reenviar" });
    expect(link).toHaveStyle({ minHeight: 44 });
    await fireEvent.press(link);
    expect(onResend).toHaveBeenCalledTimes(1);
  });
});
