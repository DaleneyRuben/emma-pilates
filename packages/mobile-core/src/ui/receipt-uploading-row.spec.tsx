import { render } from "@testing-library/react-native";

import { ReceiptUploadingRow } from "./receipt-uploading-row";
import { rosa } from "./tokens";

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

  // C10u2, E-M11a, E-D32i: «Preparando foto…» draws the upload on a rosa 100
  // disc; E-P05c keeps the rosa 50 one.
  it("draws the upload glyph on a rosa 100 disc, or rosa 50 when soft", async () => {
    const screen = await render(
      <>
        <ReceiptUploadingRow testID="preparing" title="Preparando foto…" />
        <ReceiptUploadingRow softDisc testID="soft" title="Preparando foto…" />
      </>,
    );

    expect(screen.getByTestId("preparing-disc")).toHaveStyle({ backgroundColor: rosa[100] });
    expect(screen.getByTestId("soft-disc")).toHaveStyle({ backgroundColor: rosa[50] });
  });
});
