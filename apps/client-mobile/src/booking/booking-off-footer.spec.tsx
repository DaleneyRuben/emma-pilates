import { render } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { BookingOffFooter } from "./booking-off-footer";

// C04f3: the error under the footer's action is a centred group, a 16 pt
// alert and a 13 pt Destructivo sentence.
describe("BookingOffFooter", () => {
  it("centres a failed new payment's line at the secundario size", async () => {
    const screen = await render(
      <BookingOffFooter
        busy={false}
        error="No pudimos iniciar un nuevo pago. Inténtalo de nuevo."
        onAction={jest.fn()}
        reason="rejected"
      />,
    );

    const sentence = screen.getByText("No pudimos iniciar un nuevo pago. Inténtalo de nuevo.");
    expect(sentence).toHaveStyle({ color: "#A04640", fontSize: 14 });
    // On two lines the alert stays beside the words, not at the far left.
    expect(StyleSheet.flatten(sentence.props.style).textAlign).toBeUndefined();
    let row = sentence.parent;
    while (row !== null && StyleSheet.flatten(row.props.style)?.flexDirection !== "row") {
      row = row.parent;
    }
    expect(row).toHaveStyle({ justifyContent: "center" });
  });
});
