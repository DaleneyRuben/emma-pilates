import { largeTextVariants, maxTextScale, textTones, textVariants } from "./type-scale";

const display = "Oranienbaum_400Regular";
const sizesOf = (test: (fontFamily: string) => boolean) => [
  ...new Set(
    Object.values(textVariants)
      .filter((style) => test(style.fontFamily))
      .map((style) => style.fontSize),
  ),
];

// Follow-up 371 (owner, 2026-12-25): two fonts and eight sizes. A new size, a
// new face or a third font fails here: ask for a board before adding one.
describe("the type scale", () => {
  it("draws with Oranienbaum and Fira Sans only, by the face's file", () => {
    for (const style of Object.values(textVariants)) {
      expect(style.fontFamily).toMatch(
        /^(Oranienbaum_400Regular|FiraSans_(400|500|600)[A-Za-z_]+)$/,
      );
      expect(style).not.toHaveProperty("fontWeight");
    }
  });

  it("keeps Oranienbaum for titles and main figures, never under 30", () => {
    // 64 is a tablet's big title; 80 and 104 are Mi plan's ring (follow-up 372).
    expect(sizesOf((family) => family === display).sort((a, b) => a - b)).toEqual([
      34, 38, 44, 64, 80, 104,
    ]);
  });

  it("writes everything else in five sizes of Fira Sans", () => {
    expect(sizesOf((family) => family !== display).sort((a, b) => a - b)).toEqual([
      12, 14, 16, 17, 20,
    ]);
  });

  it.each([
    ["momento", display, 44, 46],
    ["momento-tableta", display, 64, 67],
    ["titulo-pagina", display, 34, 37],
    ["cifra-grande", display, 38, 42],
    ["titulo-seccion", "FiraSans_600SemiBold", 20, 25],
    ["cifra", "FiraSans_600SemiBold", 20, 25],
    ["boton", "FiraSans_600SemiBold", 17, 20],
    ["numero-dia", "FiraSans_600SemiBold", 17, 20],
    ["titulo-fila", "FiraSans_500Medium", 16, 22],
    ["cuerpo", "FiraSans_400Regular", 16, 22],
    ["valor", "FiraSans_600SemiBold", 16, 21],
    ["secundario", "FiraSans_400Regular", 14, 21],
    ["enlace", "FiraSans_600SemiBold", 14, 20],
    ["pestana", "FiraSans_500Medium", 14, 17],
    ["pastilla", "FiraSans_600SemiBold", 12, 14],
  ] as const)("draws %s as the approved table", (variant, fontFamily, fontSize, lineHeight) => {
    expect(textVariants[variant]).toMatchObject({ fontFamily, fontSize, lineHeight });
  });

  it("allows only titles, figures and strong text on 100, 200 or 500", () => {
    expect(largeTextVariants).toEqual([
      "momento",
      "momento-tableta",
      "titulo-pagina",
      "hora-grande",
      "hora-tarjeta",
      "hora-lista",
      "titulo-seccion",
      "cifra-grande",
      "cifra",
      "valor",
    ]);
  });

  // Follow-up 292 adds Destructivo, for «Cerrar sesión» on white; 293 adds
  // texto-pie, for Perfil's footer on Fondo.
  it("has four tones and a 1.3 cap on the phone's text size", () => {
    expect(textTones).toEqual({
      button: "#FFFFFF",
      ink: "#4A4A4A",
      onDark: "#FFFDFA",
      onRose: "#6A4643",
      link: "#93615D",
      destructivo: "#A04640",
      "texto-pie": "#4A4A4A",
    });
    expect(maxTextScale).toBe(1.3);
  });
});

describe("the loaded fonts", () => {
  it("are the four faces the scale uses and the field example's italic", () => {
    const { fontAssets } = require("./fonts") as { fontAssets: Record<string, unknown> };

    expect(Object.keys(fontAssets).sort()).toEqual([
      "FiraSans_400Regular",
      "FiraSans_400Regular_Italic",
      "FiraSans_500Medium",
      "FiraSans_600SemiBold",
      "Oranienbaum_400Regular",
    ]);
  });

  // Audit: the large figures use proportional digits, as the kit draws them.
  it("leaves tabular figures out of the hour and the amounts", () => {
    for (const variant of ["hora-grande", "cifra-grande", "cifra"] as const) {
      expect(textVariants[variant]).not.toHaveProperty("fontVariant");
    }
  });
});
