import { render, within } from "@testing-library/react-native";

import { bolivia } from "./phone-number";
import { PhonePromptSheet } from "./phone-prompt-sheet";

const hidden = { includeHiddenElements: true };

const renderSheet = (failed = false, missing = true) =>
  render(
    <PhonePromptSheet
      busy={false}
      error={null}
      failed={failed}
      missing={missing}
      onChange={jest.fn()}
      onLater={jest.fn()}
      onSave={jest.fn()}
      value={{ country: bolivia, digits: "" }}
      visible
    />,
  );

// Audit CB-09 (C02h, C02h2, C02h3): the boards' sheet look.
describe("PhonePromptSheet", () => {
  it("draws the grabber, the centred phone disc and the 28 pt corners", async () => {
    const screen = await renderSheet();

    const sheet = screen.getByTestId("phone-prompt-sheet");
    expect(sheet).toHaveStyle({ borderTopLeftRadius: 28, paddingHorizontal: 16, paddingTop: 12 });
    const inSheet = within(sheet);
    expect(inSheet.getByTestId("sheet-grabber")).toHaveStyle({
      backgroundColor: "#DAB9AB",
      height: 5,
      width: 36,
    });
    expect(inSheet.getByTestId("phone-prompt-disc")).toHaveStyle({
      alignSelf: "center",
      backgroundColor: "#F9E7DF",
      height: 56,
    });
    expect(inSheet.getByTestId("glyph-phone", hidden)).toHaveProp("width", 28);
  });

  it("says a failed save in the field's 13 pt error", async () => {
    const screen = await renderSheet(true);

    expect(
      screen.getByRole("alert", { name: "No pudimos guardar tu celular. Inténtalo de nuevo." }),
    ).toHaveStyle({ fontSize: 13 });
  });

  // C02h2: «Revisa tu celular» says it with the field's error, no paragraph.
  it("leaves the paragraph out when the saved number is not a mobile", async () => {
    const screen = await renderSheet(false, false);

    expect(screen.getByText("Revisa tu celular")).toBeOnTheScreen();
    expect(screen.queryByText(/El número que tenemos/)).toBeNull();
    expect(screen.queryByText(/WhatsApp/)).toBeNull();
  });

  it("keeps the reason when the number is missing (C02h)", async () => {
    const screen = await renderSheet();

    expect(screen.getByText(/WhatsApp/)).toBeOnTheScreen();
  });
});
