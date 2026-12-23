import { render, within } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { ReceiptUploadingRow } from "./receipt-uploading-row";
import { textVariants } from "./type-scale";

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

    expect(screen.getByTestId("preparing-disc")).toHaveStyle({ backgroundColor: "#EFE1DD" });
    expect(screen.getByTestId("soft-disc")).toHaveStyle({ backgroundColor: "#FAF7F2" });
  });

  // 344u: the photo starts and the percent ends with the lines around the row.
  it("has no side padding of its own", async () => {
    const screen = await render(<ReceiptUploadingRow testID="row" title="Preparando foto…" />);

    expect(StyleSheet.flatten(screen.getByTestId("row").props.style)).not.toHaveProperty(
      "paddingHorizontal",
    );
  });

  // C10u keeps the percent at the row's end in titulo-fila.
  it("ends the row with the percent by default", async () => {
    const screen = await render(<ReceiptUploadingRow progress={0.6} />);

    expect(screen.getByText("60 %")).toHaveStyle(textVariants["titulo-fila"]);
    expect(screen.queryByTestId("receipt-uploading-bar")).toBeNull();
  });

  // Audit SD-16 (E-D32j, E-M11): the staff boards put it beside the bar.
  it("puts the percent beside the bar in secundario when asked", async () => {
    const screen = await render(<ReceiptUploadingRow percentBesideBar progress={0.6} />);

    const bar = screen.getByTestId("receipt-uploading-bar");
    expect(bar).toHaveStyle({ alignItems: "center", flexDirection: "row", gap: 8 });
    expect(within(bar).getByText("60 %")).toHaveStyle(textVariants.secundario);
    expect(within(bar).getByRole("progressbar")).toHaveStyle({ flex: 1 });
  });
});
