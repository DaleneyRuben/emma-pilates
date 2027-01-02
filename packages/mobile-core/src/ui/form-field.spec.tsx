import { fireEvent, render } from "@testing-library/react-native";
import { Platform } from "react-native";

import { FormField } from "./form-field";

// MOB-059, design follow-up 92: every password field carries an eye inside its right end.
describe("FormField password control", () => {
  it("starts hidden with a «Mostrar contraseña» button", async () => {
    const screen = await render(<FormField label="Contraseña" secureTextEntry value="Calma2026" />);

    expect(screen.getByLabelText("Contraseña")).toHaveProp("secureTextEntry", true);
    expect(screen.getByRole("button", { name: "Mostrar contraseña" })).toBeOnTheScreen();
  });

  it("shows the typed text and offers to hide it again, keeping the value", async () => {
    const screen = await render(<FormField label="Contraseña" secureTextEntry value="Calma2026" />);

    await fireEvent.press(screen.getByRole("button", { name: "Mostrar contraseña" }));

    const input = screen.getByLabelText("Contraseña");
    expect(input).toHaveProp("secureTextEntry", false);
    expect(input).toHaveProp("value", "Calma2026");
    expect(screen.getByRole("button", { name: "Ocultar contraseña" })).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Ocultar contraseña" }));

    expect(screen.getByLabelText("Contraseña")).toHaveProp("secureTextEntry", true);
  });

  it("toggles each field on its own", async () => {
    const screen = await render(
      <>
        <FormField label="Contraseña nueva" secureTextEntry />
        <FormField label="Confirmar contraseña" secureTextEntry />
      </>,
    );

    await fireEvent.press(screen.getAllByRole("button", { name: "Mostrar contraseña" })[0]);

    expect(screen.getByLabelText("Contraseña nueva")).toHaveProp("secureTextEntry", false);
    expect(screen.getByLabelText("Confirmar contraseña")).toHaveProp("secureTextEntry", true);
  });

  it("keeps typed text clear of the eye", async () => {
    const screen = await render(<FormField label="Contraseña" secureTextEntry />);

    expect(screen.getByLabelText("Contraseña")).toHaveStyle({ paddingRight: 52 });
    expect(screen.getByRole("button", { name: "Mostrar contraseña" })).toHaveStyle({
      height: 44,
      width: 44,
    });
  });

  it("disables the eye with a disabled field", async () => {
    const screen = await render(<FormField editable={false} label="Contraseña" secureTextEntry />);

    expect(screen.getByRole("button", { name: "Mostrar contraseña" })).toBeDisabled();
  });

  it("draws no eye on a field that is not a password", async () => {
    const screen = await render(<FormField label="Correo electrónico" />);

    expect(screen.queryByRole("button")).toBeNull();
  });
});

// Follow-up 285 rule 7: the example text is italic, what is typed is not.
describe("FormField example text", () => {
  it("leaves italic once something is typed, even when the field keeps its own value", async () => {
    const screen = await render(<FormField label="Nombre" placeholder="Tu nombre" />);
    const field = screen.getByLabelText("Nombre");

    expect(field).toHaveStyle({ fontFamily: "FiraSans_400Regular_Italic" });

    await fireEvent.changeText(field, "Lucía");

    expect(screen.getByLabelText("Nombre")).toHaveStyle({ fontFamily: "FiraSans_400Regular" });
  });
});

describe("FormField text", () => {
  it("keeps the field's face and size over a caller's style", async () => {
    const loose = { fontSize: 20, marginTop: 4 };
    const screen = await render(<FormField label="Nombre" style={loose} value="Lucía" />);

    expect(screen.getByLabelText("Nombre")).toHaveStyle({
      fontFamily: "FiraSans_400Regular",
      fontSize: 16,
      marginTop: 4,
    });
  });

  // UI audit, STB-050 and STB-051.
  it("keeps the same air over a tall field's words, and its caret in the app's rose", async () => {
    const screen = await render(<FormField label="Mensaje" multiline />);

    expect(screen.getByLabelText("Mensaje")).toHaveStyle({ paddingVertical: 12 });
    expect(screen.getByLabelText("Mensaje")).toHaveProp("selectionColor", "#93615D");
    expect(screen.getByLabelText("Mensaje")).toHaveProp("cursorColor", "#93615D");
  });

  // Review of PR #489: Android paints the selection colour opaque behind the words.
  it("lets the selected words show on Android", async () => {
    jest.replaceProperty(Platform, "OS", "android");
    const screen = await render(<FormField label="Mensaje" value="Hola" />);

    const field = screen.getByLabelText("Mensaje");
    expect(field).toHaveProp("selectionColor", "rgba(147,97,93,0.3)");
    expect(field).toHaveProp("cursorColor", "#93615D");
    expect(field).toHaveProp("selectionHandleColor", "#93615D");
    jest.restoreAllMocks();
  });
});
