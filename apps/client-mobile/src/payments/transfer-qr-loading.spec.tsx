import { render } from "@testing-library/react-native";

import { TransferQrCard } from "./transfer-qr-card";

// C10q: while the studio QR loads, its place is a rosa 200 bone.
describe("Transfer QR while it loads", () => {
  it("holds the QR's place with a 108 rosa 200 bone", async () => {
    const fetcher = jest.fn(() => new Promise<Response>(() => {}));
    const screen = await render(<TransferQrCard fetcher={fetcher} />);

    expect(screen.getByTestId("qr-placeholder", { includeHiddenElements: true })).toHaveStyle({
      backgroundColor: "#E7CCBF",
      borderRadius: 14,
      height: 108,
      width: 108,
    });
  });
});
