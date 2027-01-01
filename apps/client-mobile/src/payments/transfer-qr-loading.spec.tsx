import { render } from "@testing-library/react-native";

import { TransferQrCard } from "./transfer-qr-card";

// C10q: while the studio QR loads, its place is a rosa 200 bone.
describe("Transfer QR while it loads", () => {
  it("holds the QR's place with a #EFE1DD bone its own size", async () => {
    const fetcher = jest.fn(() => new Promise<Response>(() => {}));
    const screen = await render(<TransferQrCard fetcher={fetcher} />);

    expect(screen.getByTestId("qr-placeholder", { includeHiddenElements: true })).toHaveStyle({
      backgroundColor: "#EFE1DD",
      borderRadius: 14,
      height: 146,
      width: 146,
    });
  });
});
