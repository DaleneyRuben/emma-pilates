import { cleanup, fireEvent, render } from "@testing-library/react-native";

import { AmountSheet } from "./salary-sheets";

// «Bs 1.500» is how the app writes it, so typing it that way is the same amount.
describe("the amount of a salary typed with its thousands' dot", () => {
  afterEach(async () => {
    await cleanup();
  });

  it("is saved as it reads", async () => {
    const onSave = jest.fn();
    const screen = await render(
      <AmountSheet centavos={45_000} onClose={jest.fn()} onSave={onSave} visible />,
    );
    await fireEvent.changeText(screen.getByTestId("salary-amount-input"), "1.500");
    expect(screen.queryByText("Escribe un monto mayor a cero.")).toBeNull();
    await fireEvent.press(screen.getByTestId("salary-amount-confirm"));
    expect(onSave).toHaveBeenCalledWith(150_000);
  });
});
