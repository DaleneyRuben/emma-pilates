import { findTypeProblems, type MeasuredText } from "./type-audit";

const PLOMO = "rgb(74, 74, 74)";
const PROFUNDO = "rgb(147, 97, 93)";
const EMPOLVADO = "rgb(218, 189, 184)";
const CALIDO = "rgb(255, 253, 250)";

const text = (overrides: Partial<MeasuredText>): MeasuredText => ({
  text: "Hola",
  family: '"Fira Sans", ui-sans-serif',
  size: 15,
  weight: 400,
  color: PLOMO,
  background: CALIDO,
  opacity: 1,
  upper: false,
  off: false,
  underlined: false,
  ...overrides,
});

const problems = (measured: Partial<MeasuredText>, narrow = false) =>
  findTypeProblems([text(measured)], narrow)[0]?.problems ?? [];

describe("the type audit (follow-up 345)", () => {
  it("accepts the styles of the scale", () => {
    const scale: Partial<MeasuredText>[] = [
      { family: "Oranienbaum", size: 34 },
      { family: "Oranienbaum", size: 38 },
      { family: "Crimson Pro", size: 26, weight: 600 },
      { family: "Crimson Pro", size: 20, weight: 600 },
      { size: 16, weight: 500 },
      { size: 16, weight: 700 },
      { size: 15 },
      { size: 14, weight: 500 },
      { size: 14, weight: 600, upper: true },
      { size: 12, weight: 600 },
    ];
    expect(findTypeProblems(scale.map(text), false)).toEqual([]);
  });

  it("uses the phone's button sizes at 420 px", () => {
    expect(problems({ size: 19, weight: 700 }, true)).toEqual([]);
    expect(problems({ size: 19, weight: 700 })).toEqual([
      "off the scale (Fira Sans 19 700)",
    ]);
  });

  it("flags a size, weight, case or family off the scale", () => {
    expect(problems({ size: 17 })).toEqual([
      "off the scale (Fira Sans 17 400)",
    ]);
    expect(problems({ upper: true })).toEqual([
      "off the scale (Fira Sans 15 400 upper)",
    ]);
    expect(problems({ family: "Lora", size: 15 })).toEqual([
      "off the scale (Lora 15 400)",
    ]);
  });

  it("flags the colour pairs that are not readable", () => {
    expect(problems({ color: PROFUNDO, background: EMPOLVADO })).toEqual([
      `${PROFUNDO} on ${EMPOLVADO}`,
    ]);
    expect(problems({ color: CALIDO })).toEqual([`${CALIDO} on ${CALIDO}`]);
    expect(problems({ color: CALIDO, background: PROFUNDO })).toEqual([]);
    expect(
      problems({ color: "rgb(106, 70, 67)", background: EMPOLVADO }),
    ).toEqual([]);
  });

  it("flags a colour outside the palette, dimmed text and underlines", () => {
    expect(problems({ color: "rgb(1, 2, 3)" })).toEqual([
      "colour rgb(1, 2, 3)",
    ]);
    expect(problems({ opacity: 0.7 })).toEqual(["opacity 0.70"]);
    expect(problems({ opacity: 0.4, off: true })).toEqual([]);
    expect(problems({ underlined: true })).toEqual([
      "underlined (no link is, 345)",
    ]);
  });
});
