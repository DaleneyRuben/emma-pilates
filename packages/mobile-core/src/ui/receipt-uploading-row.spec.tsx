import { render } from "@testing-library/react-native";

import { ReceiptUploadingRow } from "./receipt-uploading-row";

// Test session, #405 Android retest: the picked photo showed only near 80 %.
// A full-size photo decodes slowly and fades in; the thumbnail asks Android
// for a downsampled decode and no fade.
describe("ReceiptUploadingRow", () => {
  it("draws the picked photo small and at once", async () => {
    const screen = await render(
      <ReceiptUploadingRow localUri="file:///picked.jpg" progress={0} title="Subiendo tu QR" />,
    );

    const photo = screen.getByTestId("receipt-uploading-photo");
    expect(photo).toHaveProp("resizeMethod", "resize");
    expect(photo).toHaveProp("fadeDuration", 0);
  });
});
