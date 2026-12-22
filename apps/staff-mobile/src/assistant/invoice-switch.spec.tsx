import { invoiceChoiceFrom } from "@pilates/mobile-core";
import { render } from "@testing-library/react-native";

import { InvoiceSwitch } from "./invoice-switch";

// 344u: the days' closed card draws the line over «Pide factura»; while a
// first plan waits for the studio's rules there are no days over it.
describe("«Pide factura» with no invoice", () => {
  it("has its own top line only when the days are not over it", async () => {
    const choice = invoiceChoiceFrom(null);
    const screen = await render(<InvoiceSwitch onChange={jest.fn()} value={choice} />);
    const block = () => screen.getByTestId("invoice-switch-block");
    expect(block()).toHaveStyle({ borderBottomWidth: 1, borderTopWidth: 0 });

    await screen.rerender(<InvoiceSwitch onChange={jest.fn()} underDays={false} value={choice} />);
    expect(block()).toHaveStyle({ borderBottomWidth: 1, borderTopWidth: 1 });
  });
});
