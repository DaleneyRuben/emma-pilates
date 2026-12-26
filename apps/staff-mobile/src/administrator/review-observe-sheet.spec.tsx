import { render } from "@testing-library/react-native";

import { ReviewObserveSheet } from "./review-observe-sheet";

describe("the sheet of a payment that did not arrive", () => {
  it("still starts its sentence when the Client has no name", async () => {
    const screen = await render(
      <ReviewObserveSheet
        busy={false}
        clientName=""
        failureRow={null}
        onDismiss={jest.fn()}
        onObserve={jest.fn()}
        visible
      />,
    );

    expect(
      screen.getByText("La clienta no podrá reservar hasta regularizar su pago."),
    ).toBeOnTheScreen();
  });
});
