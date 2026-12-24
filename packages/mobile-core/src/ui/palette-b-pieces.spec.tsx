import { fireEvent, render } from "@testing-library/react-native";

import {
  Chip,
  ExceptionPill,
  FormErrorSummary,
  FormField,
  IconRow,
  IconRowGroup,
  NoticeRow,
  PersonAvatar,
  PhoneField,
  SeatPill,
  StatePill,
} from "../index";
import { bolivia } from "../account/phone-number";
import { textVariants } from "./type-scale";

const hidden = { includeHiddenElements: true };

// FIX-089 (BotonAPiezas, owner 2026-11-19): the shared pieces of palette B.
describe("Chip", () => {
  it("fills the selected chip in 600 with a white pastilla label", async () => {
    const screen = await render(<Chip label="Hoy" onPress={jest.fn()} selected />);

    expect(screen.getByRole("button", { name: "Hoy" })).toHaveStyle({
      backgroundColor: "#93615D",
      minHeight: 44,
    });
    expect(screen.getByRole("button", { name: "Hoy" })).toBeSelected();
    expect(screen.getByText("Hoy")).toHaveStyle({ ...textVariants.pastilla, color: "#FFFDFA" });
  });

  it("outlines the unselected chip in Arcilla on Crema and reaches 44 pt", async () => {
    const onPress = jest.fn();
    const screen = await render(<Chip label="Mañana" onPress={onPress} selected={false} />);

    const chip = screen.getByRole("button", { name: "Mañana" });
    expect(chip).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderColor: "#C8A09D",
      borderWidth: 1,
    });
    expect(chip).toHaveStyle({ minHeight: 44 });
    // Follow-up 285, rule 4: the same weight selected or not.
    expect(screen.getByText("Mañana")).toHaveStyle({ ...textVariants.pastilla, color: "#4A4A4A" });
    await fireEvent.press(chip);
    expect(onPress).toHaveBeenCalled();
  });
});

describe("ExceptionPill", () => {
  // Redesign (lote 1): a state label is a small rounded rectangle, never a
  // pill shape, so it does not look tappable (rule 18).
  it("says the state in ink pastilla on a white label with an Arcilla rule", async () => {
    const screen = await render(<ExceptionPill>Por vencer</ExceptionPill>);

    expect(screen.getByTestId("exception-pill")).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderColor: "#C8A09D",
      borderRadius: 8,
      minHeight: 24,
    });
    expect(screen.getByText("Por vencer")).toHaveStyle({
      ...textVariants.pastilla,
      color: "#4A4A4A",
    });
  });
});

describe("StatePill tones", () => {
  it.each([
    ["solid", "#93615D", "#FFFDFA"],
    ["white", "#FFFDFA", "#4A4A4A"],
    ["danger", "#FFFDFA", "#A04640"],
  ] as const)("draws the %s label", async (tone, ground, ink) => {
    const screen = await render(<StatePill tone={tone}>1 lugar</StatePill>);

    expect(screen.getByTestId("exception-pill")).toHaveStyle({ backgroundColor: ground });
    expect(screen.getByText("1 lugar")).toHaveStyle({ color: ink });
  });

  // Owner decision 344n: a tag on a rose card is words alone, with no box.
  it("says a tag on a rose card as a plain cacao label", async () => {
    const screen = await render(<StatePill tone="onRose">1 lugar</StatePill>);

    const tag = screen.getByTestId("exception-pill");
    expect(tag).not.toHaveStyle({ backgroundColor: "#FFFDFA" });
    expect(tag).not.toHaveStyle({ borderWidth: 1 });
    expect(tag).not.toHaveStyle({ paddingHorizontal: 8 });
    expect(screen.getByText("1 lugar")).toHaveStyle({
      ...textVariants.etiqueta,
      color: "#6A4643",
    });
  });
});

describe("SeatPill", () => {
  it("says the places as plain text, never a pill", async () => {
    const screen = await render(<SeatPill>4 de 8 lugares</SeatPill>);

    expect(screen.getByTestId("seat-pill")).not.toHaveStyle({ backgroundColor: "#E7CCBF" });
    expect(screen.getByText("4 de 8 lugares")).toHaveStyle({ color: "#4A4A4A" });
  });
});

describe("FormErrorSummary (FormB)", () => {
  // Audit (kit `aviso` danger): white, outlined in Destructivo, the alert icon, red words.
  it("counts what is missing in Destructivo with the alert icon and lists the fields", async () => {
    const screen = await render(<FormErrorSummary fields={["Clases", "Precio"]} />);

    expect(screen.getByTestId("form-error-summary")).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderColor: "#A04640",
    });
    expect(
      screen.getByTestId("form-error-summary-icon", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
    expect(screen.getByText("Faltan 2 datos para guardar")).toHaveStyle({
      ...textVariants["titulo-fila"],
      color: "#A04640",
    });
    expect(screen.getByText("Clases · Precio")).toHaveStyle({
      ...textVariants.cuerpo,
      color: "#A04640",
    });
  });

  it("names another action than saving", async () => {
    const screen = await render(
      <FormErrorSummary action="enviar" fields={["NIT", "Razón social"]} />,
    );

    expect(screen.getByText("Faltan 2 datos para enviar")).toBeOnTheScreen();
  });

  it("speaks in the singular for one field", async () => {
    const screen = await render(<FormErrorSummary fields={["Nombre"]} />);

    expect(screen.getByText("Falta 1 dato para guardar")).toBeOnTheScreen();
  });

  it("draws nothing while nothing is missing", async () => {
    const screen = await render(<FormErrorSummary fields={[]} />);

    expect(screen.queryByTestId("form-error-summary")).toBeNull();
  });
});

describe("FormField (FormB)", () => {
  it("labels the field in compacto-600 and gives the example as a secundario hint", async () => {
    const screen = await render(<FormField hint="Ej.: 77712345" label="Celular" />);

    expect(screen.getByText("Celular")).toHaveStyle(textVariants["compacto-600"]);
    expect(screen.getByText("Ej.: 77712345")).toHaveStyle(textVariants.secundario);
    expect(screen.getByLabelText("Celular")).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderColor: "#4A4A4A",
      borderRadius: 14,
      borderWidth: 1,
      minHeight: 52,
    });
  });

  it("marks an invalid field with a 2 pt Destructivo border and a secundario alert", async () => {
    const screen = await render(<FormField error="Falta este dato" label="Clases" />);

    expect(screen.getByLabelText("Clases")).toHaveStyle({ borderColor: "#A04640", borderWidth: 2 });
    expect(screen.getByRole("alert")).toHaveTextContent("Falta este dato");
    expect(screen.getByText("Falta este dato")).toHaveStyle(textVariants.secundario);
  });

  it("never shows dots as a password placeholder", async () => {
    const screen = await render(
      <FormField label="Contraseña" placeholder="••••••" secureTextEntry />,
    );

    expect(screen.getByLabelText("Contraseña")).not.toHaveProp("placeholder", "••••••");
  });
});

describe("optional fields (FormB)", () => {
  it("draws «(opcional)» in regular compacto after the label", async () => {
    const screen = await render(<FormField label="Nota" optional />);

    expect(screen.getByText("(opcional)")).toHaveStyle(textVariants.compacto);
    expect(screen.getByLabelText("Nota (opcional)")).toBeOnTheScreen();
  });
});

describe("PhoneField (FormB)", () => {
  it("labels like every field and marks an error with 2 pt and a secundario alert", async () => {
    const screen = await render(
      <PhoneField
        error="Escribe 8 dígitos."
        onChange={jest.fn()}
        value={{ country: bolivia, digits: "7" }}
      />,
    );

    expect(screen.getByText("Celular")).toHaveStyle(textVariants["compacto-600"]);
    expect(screen.getByRole("alert")).toHaveTextContent("Escribe 8 dígitos.");
    expect(screen.getByText("Escribe 8 dígitos.")).toHaveStyle(textVariants.secundario);
    expect(screen.getByTestId("phone-field-box")).toHaveStyle({
      borderColor: "#A04640",
      borderWidth: 2,
    });
  });
});

describe("no tinted discs behind icons", () => {
  it("draws icon rows without a disc", async () => {
    const screen = await render(
      <IconRowGroup>
        <IconRow icon="pin" label="Sucursal" value="Achumani" />
      </IconRowGroup>,
    );

    expect(screen.queryByTestId("icon-row-disc", hidden)).toBeNull();
  });

  it("draws a notice without a disc", async () => {
    const screen = await render(<NoticeRow message="Esto no se puede deshacer." />);

    expect(screen.queryByTestId("notice-row-disc", hidden)).toBeNull();
  });
});

describe("PersonAvatar", () => {
  it("draws the initials in Fira SemiBold 14, Plomo on #EFE1DD (344j)", async () => {
    const screen = await render(<PersonAvatar name="Carla Prueba" photoUri={null} size={40} />);

    expect(screen.getByText("CP")).toHaveStyle({
      ...textVariants["boton-chico"],
      color: "#4A4A4A",
    });
    expect(screen.toJSON()).toHaveStyle({ backgroundColor: "#EFE1DD" });
  });
});
