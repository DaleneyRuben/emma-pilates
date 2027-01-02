import { fireEvent, render } from "@testing-library/react-native";

import { Text } from "./text";
import { breakAtDots, wholeFigures } from "./whole-text";

const seen = (text: string) => text.replaceAll("\u00a0", "_").replaceAll("\u2060", "+");

// UI audit (CLI-033, CLI-038, CLI-043, CLI-044, CLI-053).
describe("wholeFigures", () => {
  it.each([
    ["Paquete de 8 clases · Bs 476", "Paquete de 8_clases · Bs_476"],
    ["Oferta · 15 % en tu plan", "Oferta · 15_% en tu plan"],
    ["Andrea Suárez · 50 min", "Andrea Suárez · 50_min"],
    ["Emma Vargas · 6 lugares", "Emma Vargas · 6_lugares"],
    ["Vence el mié 20 ene", "Vence el mié_20_ene"],
    ["Sáb 2 ene", "Sáb_2_ene"],
    ["Cancela hasta 2 h 30 antes", "Cancela hasta 2_h_30 antes"],
    ["Promoción · 1 de 2", "Promoción · 1_de_2"],
    ["El 20 de enero", "El 20_de_enero"],
    ["¡Llevas 2 clases esta semana! 💪", "¡Llevas 2_clases esta semana!_💪"],
    ["Revisamos la falla del Reformer 3.", "Revisamos la falla del Reformer_3."],
    ["Calle 12 esquina Sucre", "Calle 12 esquina Sucre"],
    ["Palomar 3", "Palomar 3"],
    ["¡Tu primera clase es el jue 7 ene! ✨", "¡Tu primera clase es el jue_7_ene!_✨"],
    ["Reformer · 09:00 – 10:00", "Reformer · 09:00_–+_10:00"],
    ["Envíalo hasta mañana a las 08:00", "Envíalo hasta mañana a_las_08:00"],
    ["Lucía Fernández · NIT 4567890", "Lucía Fernández · NIT_4567890"],
    ["NIT o CI", "NIT o CI"],
    ["Va a las clases", "Va a las clases"],
  ])("ties the figures of %p", (text, tied) => {
    expect(seen(wholeFigures(text))).toBe(tied);
  });
});

// UI audit (CLI-011).
describe("breakAtDots", () => {
  it("leaves no dot at the end nor at the start of a line", () => {
    expect(breakAtDots("mar 15 dic · 09:00", ["mar 15 dic · ", "09:00"])).toBe("mar 15 dic\n09:00");
    expect(breakAtDots("Reformer · sáb 2 ene · 09:00", ["Reformer · sáb 2 ene ", "· 09:00"])).toBe(
      "Reformer · sáb 2 ene\n09:00",
    );
  });

  it("reads a line drawn in capitals", () => {
    expect(breakAtDots("Tu próxima clase · sáb 2", ["TU PRÓXIMA CLASE ·", "SÁB 2"])).toBe(
      "Tu próxima clase\nsáb 2",
    );
  });

  it("keeps a text whose lines break elsewhere, or that was cut", () => {
    expect(breakAtDots("Ana Ruiz · Centro", ["Ana ", "Ruiz · Centro"])).toBe("Ana Ruiz · Centro");
    expect(breakAtDots("Ana Ruiz · Centro", ["Ana Ruiz · C…"])).toBe("Ana Ruiz · Centro");
  });
});

describe("Text", () => {
  const lines = (...texts: string[]) => ({
    nativeEvent: { lines: texts.map((text) => ({ text })) },
  });

  it("puts each fact on its line where the dot would hang", async () => {
    const screen = await render(<Text variant="compacto">Daniela Ortiz · 50 min</Text>);
    const text = screen.getByText("Daniela Ortiz · 50 min");

    await fireEvent(text, "textLayout", lines("Daniela Ortiz ·", "50\u00a0min"));

    expect(screen.getByText(/Daniela Ortiz/).props.children).toBe("Daniela Ortiz\n50\u00a0min");
    expect(screen.getByLabelText("Daniela Ortiz · 50 min")).toBeOnTheScreen();
  });

  // UI audit, CLI-042.
  it("keeps «Bs» as it is written in a line of capitals", async () => {
    const screen = await render(<Text variant="etiqueta">Desde Bs 476</Text>);

    expect(screen.getByText("Desde Bs 476")).toBeOnTheScreen();
    expect(screen.getByText("Bs")).toHaveStyle({ textTransform: "none" });
  });

  it("starts over when its words change", async () => {
    const screen = await render(<Text variant="compacto">Ana · Centro</Text>);
    await fireEvent(screen.getByText("Ana · Centro"), "textLayout", lines("Ana ·", "Centro"));
    await screen.rerender(<Text variant="compacto">Ana · Sur</Text>);

    expect(screen.getByText("Ana · Sur")).toBeOnTheScreen();
  });

  it("is said with its plain spaces, and keeps the caller's own label", async () => {
    const screen = await render(
      <>
        <Text variant="compacto">Cuesta Bs 70</Text>
        <Text accessibilityLabel="Setenta" variant="compacto">
          Bs 70
        </Text>
      </>,
    );

    expect(screen.getByText("Cuesta Bs 70").props.accessibilityLabel).toBe("Cuesta Bs 70");
    expect(screen.getByText("Bs 70").props.accessibilityLabel).toBe("Setenta");
  });
});
