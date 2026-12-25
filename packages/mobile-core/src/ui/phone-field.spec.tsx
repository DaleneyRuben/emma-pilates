import { useState } from "react";
import { fireEvent, render, within } from "@testing-library/react-native";
import { Platform } from "react-native";

import { bolivia, phoneCountryByIso } from "../account/phone-number";
import { PhoneField, type PhoneValue } from "./phone-field";

function Harness({ initial, error }: { initial?: PhoneValue; error?: string }) {
  const [value, setValue] = useState<PhoneValue>(initial ?? { country: bolivia, digits: "" });
  return (
    <>
      <PhoneField error={error} helper="Texto de ayuda." onChange={setValue} value={value} />
      <PhoneField label="Espejo" onChange={() => undefined} value={value} />
    </>
  );
}

// FIX-037 (DES-006, follow-up 236, proposal A): one field with a tappable
// «🇧🇴 +591» prefix that opens the country list.
describe("PhoneField", () => {
  it("starts on Bolivia with an 8-digit placeholder and the helper", async () => {
    const screen = await render(<Harness />);

    expect(screen.getAllByRole("button", { name: "País: Bolivia, +591" })).toHaveLength(2);
    expect(screen.getByLabelText("Celular")).toHaveProp("placeholder", "8 dígitos");
    expect(screen.getByText("Texto de ayuda.")).toBeOnTheScreen();
  });

  it("passes the typed digits up", async () => {
    const screen = await render(<Harness />);

    await fireEvent.changeText(screen.getByLabelText("Celular"), "70712345");

    expect(screen.getByLabelText("Espejo")).toHaveProp("value", "70712345");
  });

  it("opens the country list from the prefix and switches to the picked country", async () => {
    const screen = await render(<Harness initial={{ country: bolivia, digits: "912345678" }} />);

    await fireEvent.press(screen.getAllByRole("button", { name: "País: Bolivia, +591" })[0]);

    expect(screen.getByText("Elige el país")).toBeOnTheScreen();
    expect(screen.getByText("Frecuentes")).toBeOnTheScreen();
    expect(screen.getByText("Todos los países")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Bolivia, +591", selected: true })).toBeOnTheScreen();

    await fireEvent.press(screen.getAllByRole("button", { name: "Perú, +51" })[0]);

    expect(screen.queryByText("Elige el país")).not.toBeOnTheScreen();
    expect(screen.getAllByRole("button", { name: "País: Perú, +51" })).toHaveLength(2);
    expect(screen.getByLabelText("Celular")).toHaveProp("placeholder", "9 dígitos");
    expect(screen.getByLabelText("Celular")).toHaveProp("value", "912345678");
  });

  // A form library keeps a copy of the value: the country is matched by code.
  it("ticks the chosen country once when the value holds a copy of it", async () => {
    const screen = await render(<Harness initial={{ country: { ...bolivia }, digits: "" }} />);

    await fireEvent.press(screen.getAllByRole("button", { name: "País: Bolivia, +591" })[0]);

    expect(screen.getAllByRole("button", { name: "Bolivia, +591" })).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Bolivia, +591", selected: true })).toBeOnTheScreen();
  });

  // Audit row 27 (board C01b9): the same sheet on iPhone and Android, the
  // chosen country filled rosa profundo, the search with its icon.
  it.each(["ios", "android"] as const)(
    "draws the country sheet as the board does on %s",
    async (os) => {
      Platform.OS = os;
      const screen = await render(<Harness initial={{ country: { ...bolivia }, digits: "" }} />);

      await fireEvent.press(screen.getAllByRole("button", { name: "País: Bolivia, +591" })[0]);

      // Audit CI-12 (C22k): 28 pt corners, the shared grabber, a 20 pt inset.
      expect(screen.getByTestId("country-sheet")).toHaveStyle({
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
      });
      expect(screen.getByTestId("sheet-grabber")).toHaveStyle({
        backgroundColor: "#D8C9BB",
        height: 5,
        width: 36,
      });
      expect(screen.getByText("Frecuentes")).toHaveStyle({ paddingBottom: 2, paddingTop: 10 });
      expect(screen.getByRole("header", { name: "Elige el país" })).toHaveStyle({
        paddingRight: 40,
      });
      // Design principles §2: the X, no «Cancelar» (C01b9, C22k).
      expect(screen.queryByText("Cancelar")).toBeNull();
      expect(screen.getByRole("button", { name: "Cerrar" })).toBeOnTheScreen();
      expect(
        within(screen.getByTestId("country-search")).getByTestId("glyph-search", {
          includeHiddenElements: true,
        }),
      ).toBeOnTheScreen();
      expect(screen.getByRole("button", { name: "Bolivia, +591", selected: true })).toHaveStyle({
        backgroundColor: "#93615D",
      });
      Platform.OS = "ios";
    },
  );

  it("filters the list by name or code and closes on the X", async () => {
    const screen = await render(<Harness />);

    await fireEvent.press(screen.getAllByRole("button", { name: "País: Bolivia, +591" })[0]);
    await fireEvent.changeText(screen.getByLabelText("Buscar país o código"), "+595");

    expect(screen.getByRole("button", { name: "Paraguay, +595" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Perú, +51" })).not.toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Cerrar" }));

    expect(screen.queryByText("Elige el país")).not.toBeOnTheScreen();
    expect(screen.getAllByRole("button", { name: "País: Bolivia, +591" })).toHaveLength(2);
  });

  it("shows the error under the field instead of the helper", async () => {
    const screen = await render(
      <Harness
        error="Ese número no parece un celular de Perú."
        initial={{ country: phoneCountryByIso("PE"), digits: "81234" }}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Ese número no parece un celular de Perú.");
    expect(screen.queryByText("Texto de ayuda.")).not.toBeOnTheScreen();
    // Design principles §7b (C01b2e, C22b): the field's 2 pt error border in Destructivo.
    expect(screen.getAllByTestId("phone-field-box")[0]).toHaveStyle({
      borderColor: "#A04640",
      borderWidth: 2,
    });
  });
});
