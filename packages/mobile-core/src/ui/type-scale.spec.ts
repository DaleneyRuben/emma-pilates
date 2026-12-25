import { largeTextVariants, maxTextScale, textTones, textVariants } from "./type-scale";

// Follow-up 285 (owner, 2026-11-20): thirteen styles and the named variants,
// with the apps' sizes. Each line height is the style's ratio rounded to a
// whole point. The face file carries the weight, so no style sets fontWeight.
describe("the Rosa Emma type scale", () => {
  it("holds exactly the approved styles and variants", () => {
    expect(textVariants).toEqual({
      "titulo-pagina": { fontFamily: "Oranienbaum_400Regular", fontSize: 34, lineHeight: 37 },
      "titulo-bienvenida": { fontFamily: "Oranienbaum_400Regular", fontSize: 36, lineHeight: 40 },
      "boton-solido-chico": { fontFamily: "FiraSans_700Bold", fontSize: 14, lineHeight: 17 },
      "cuerpo-grande": { fontFamily: "FiraSans_400Regular", fontSize: 16, lineHeight: 22 },
      "titulo-regla": { fontFamily: "FiraSans_500Medium", fontSize: 15, lineHeight: 20 },
      "hora-grande": { fontFamily: "Oranienbaum_400Regular", fontSize: 54, lineHeight: 54 },
      "titulo-seccion": { fontFamily: "CrimsonPro_600SemiBold", fontSize: 26, lineHeight: 30 },
      "titulo-bloque": { fontFamily: "CrimsonPro_600SemiBold", fontSize: 24, lineHeight: 29 },
      "titulo-lista": { fontFamily: "CrimsonPro_600SemiBold", fontSize: 20, lineHeight: 24 },
      "hora-tarjeta": { fontFamily: "CrimsonPro_600SemiBold", fontSize: 28, lineHeight: 32 },
      "hora-lista": { fontFamily: "CrimsonPro_600SemiBold", fontSize: 22, lineHeight: 26 },
      "cifra-grande": { fontFamily: "Oranienbaum_400Regular", fontSize: 38, lineHeight: 42 },
      "codigo-34": { fontFamily: "CrimsonPro_600SemiBold", fontSize: 34, lineHeight: 39 },
      "codigo-30": { fontFamily: "CrimsonPro_600SemiBold", fontSize: 30, lineHeight: 35 },
      "codigo-28": { fontFamily: "CrimsonPro_600SemiBold", fontSize: 28, lineHeight: 32 },
      // Follow-up 356: «Invita a una amiga».
      "titulo-18": { fontFamily: "CrimsonPro_600SemiBold", fontSize: 18, lineHeight: 22 },
      "titulo-36": {
        fontFamily: "Oranienbaum_400Regular",
        fontSize: 36,
        letterSpacing: -0.36,
        lineHeight: 37,
      },
      "titulo-44": {
        fontFamily: "Oranienbaum_400Regular",
        fontSize: 44,
        letterSpacing: -0.44,
        lineHeight: 46,
      },
      "titulo-56": {
        fontFamily: "Oranienbaum_400Regular",
        fontSize: 56,
        letterSpacing: -0.56,
        lineHeight: 58,
      },
      "titulo-68": {
        fontFamily: "Oranienbaum_400Regular",
        fontSize: 68,
        letterSpacing: -0.68,
        lineHeight: 71,
      },
      // Follow-up 357: «Elige tu plan».
      "titulo-40": {
        fontFamily: "Oranienbaum_400Regular",
        fontSize: 40,
        letterSpacing: -0.4,
        lineHeight: 42,
      },
      "titulo-46": {
        fontFamily: "Oranienbaum_400Regular",
        fontSize: 46,
        letterSpacing: -0.46,
        lineHeight: 48,
      },
      "titulo-50": {
        fontFamily: "Oranienbaum_400Regular",
        fontSize: 50,
        letterSpacing: -0.5,
        lineHeight: 52,
      },
      "titulo-52": {
        fontFamily: "Oranienbaum_400Regular",
        fontSize: 52,
        letterSpacing: -0.52,
        lineHeight: 54,
      },
      "titulo-80": {
        fontFamily: "Oranienbaum_400Regular",
        fontSize: 80,
        letterSpacing: -0.8,
        lineHeight: 83,
      },
      "titulo-92": {
        fontFamily: "Oranienbaum_400Regular",
        fontSize: 92,
        letterSpacing: -0.92,
        lineHeight: 96,
      },
      "titulo-27": {
        fontFamily: "Oranienbaum_400Regular",
        fontSize: 27,
        letterSpacing: -0.27,
        lineHeight: 30,
      },
      "titulo-29": {
        fontFamily: "Oranienbaum_400Regular",
        fontSize: 29,
        letterSpacing: -0.29,
        lineHeight: 32,
      },
      "titulo-32": {
        fontFamily: "Oranienbaum_400Regular",
        fontSize: 32,
        letterSpacing: -0.32,
        lineHeight: 35,
      },
      "titulo-33": {
        fontFamily: "Oranienbaum_400Regular",
        fontSize: 33,
        letterSpacing: -0.33,
        lineHeight: 36,
      },
      "titulo-42": {
        fontFamily: "Oranienbaum_400Regular",
        fontSize: 42,
        letterSpacing: -0.42,
        lineHeight: 46,
      },
      "titulo-62": {
        fontFamily: "Oranienbaum_400Regular",
        fontSize: 62,
        letterSpacing: -0.62,
        lineHeight: 68,
      },
      "titulo-48": {
        fontFamily: "Oranienbaum_400Regular",
        fontSize: 48,
        letterSpacing: -0.48,
        lineHeight: 50,
      },
      "titulo-26": {
        fontFamily: "Oranienbaum_400Regular",
        fontSize: 26,
        letterSpacing: -0.26,
        lineHeight: 29,
      },
      "titulo-30": {
        fontFamily: "Oranienbaum_400Regular",
        fontSize: 30,
        letterSpacing: -0.3,
        lineHeight: 33,
      },
      "titulo-60": {
        fontFamily: "Oranienbaum_400Regular",
        fontSize: 60,
        letterSpacing: -0.6,
        lineHeight: 66,
      },
      "titulo-64": {
        fontFamily: "Oranienbaum_400Regular",
        fontSize: 64,
        letterSpacing: -0.64,
        lineHeight: 67,
      },
      "titulo-84": {
        fontFamily: "Oranienbaum_400Regular",
        fontSize: 84,
        letterSpacing: -0.84,
        lineHeight: 87,
      },
      "bloque-36": { fontFamily: "CrimsonPro_600SemiBold", fontSize: 36, lineHeight: 41 },
      "fila-17": { fontFamily: "FiraSans_500Medium", fontSize: 17, lineHeight: 21 },
      "cuerpo-19": { fontFamily: "FiraSans_400Regular", fontSize: 19, lineHeight: 27 },
      "capa-18": { fontFamily: "FiraSans_400Regular", fontSize: 18, lineHeight: 25 },
      "clases-28": { fontFamily: "Oranienbaum_400Regular", fontSize: 28, lineHeight: 31 },
      "clases-32": { fontFamily: "Oranienbaum_400Regular", fontSize: 32, lineHeight: 35 },
      "cuerpo-17": { fontFamily: "FiraSans_400Regular", fontSize: 17, lineHeight: 24 },
      "clases-31": { fontFamily: "Oranienbaum_400Regular", fontSize: 31, lineHeight: 33 },
      "clases-34": { fontFamily: "Oranienbaum_400Regular", fontSize: 34, lineHeight: 36 },
      "clases-42": { fontFamily: "Oranienbaum_400Regular", fontSize: 42, lineHeight: 44 },
      "cifra-23": { fontFamily: "CrimsonPro_600SemiBold", fontSize: 23, lineHeight: 25 },
      "precio-24": { fontFamily: "CrimsonPro_600SemiBold", fontSize: 24, lineHeight: 26 },
      "precio-29": { fontFamily: "CrimsonPro_600SemiBold", fontSize: 29, lineHeight: 32 },
      "capa-14": { fontFamily: "FiraSans_400Regular", fontSize: 14, lineHeight: 18 },
      "capa-16": { fontFamily: "FiraSans_400Regular", fontSize: 16, lineHeight: 21 },
      "capa-14-600": { fontFamily: "FiraSans_600SemiBold", fontSize: 14, lineHeight: 18 },
      "capa-16-600": { fontFamily: "FiraSans_600SemiBold", fontSize: 16, lineHeight: 21 },
      "titulo-76": {
        fontFamily: "Oranienbaum_400Regular",
        fontSize: 76,
        letterSpacing: -0.76,
        lineHeight: 79,
      },
      "titulo-34": {
        fontFamily: "Oranienbaum_400Regular",
        fontSize: 34,
        letterSpacing: -0.34,
        lineHeight: 35,
      },
      "titulo-78": {
        fontFamily: "Oranienbaum_400Regular",
        fontSize: 78,
        letterSpacing: -0.78,
        lineHeight: 81,
      },
      "cuerpo-20": { fontFamily: "FiraSans_400Regular", fontSize: 20, lineHeight: 28 },
      "correo-21": { fontFamily: "FiraSans_600SemiBold", fontSize: 21, lineHeight: 29 },
      "boton-17": { fontFamily: "FiraSans_600SemiBold", fontSize: 17, lineHeight: 20 },
      "capa-titulo-19": { fontFamily: "CrimsonPro_600SemiBold", fontSize: 19, lineHeight: 24 },
      "capa-titulo-20": { fontFamily: "CrimsonPro_600SemiBold", fontSize: 20, lineHeight: 25 },
      "capa-titulo-22": { fontFamily: "CrimsonPro_600SemiBold", fontSize: 22, lineHeight: 28 },
      "capa-titulo-24": { fontFamily: "CrimsonPro_600SemiBold", fontSize: 24, lineHeight: 30 },
      "capa-15-600": { fontFamily: "FiraSans_600SemiBold", fontSize: 15, lineHeight: 20 },
      "capa-18-600": { fontFamily: "FiraSans_600SemiBold", fontSize: 18, lineHeight: 23 },
      "proximo-34": {
        fontFamily: "Oranienbaum_400Regular",
        fontSize: 34,
        letterSpacing: -0.34,
        lineHeight: 35,
      },
      "proximo-42": {
        fontFamily: "Oranienbaum_400Regular",
        fontSize: 42,
        letterSpacing: -0.42,
        lineHeight: 43,
      },
      "proximo-44": {
        fontFamily: "Oranienbaum_400Regular",
        fontSize: 44,
        letterSpacing: -0.44,
        lineHeight: 45,
      },
      "proximo-58": {
        fontFamily: "Oranienbaum_400Regular",
        fontSize: 58,
        letterSpacing: -0.58,
        lineHeight: 59,
      },
      "proximo-62": {
        fontFamily: "Oranienbaum_400Regular",
        fontSize: 62,
        letterSpacing: -0.62,
        lineHeight: 63,
      },
      "bienvenida-38": {
        fontFamily: "Oranienbaum_400Regular",
        fontSize: 38,
        letterSpacing: -0.38,
        lineHeight: 42,
      },
      "bienvenida-58": {
        fontFamily: "Oranienbaum_400Regular",
        fontSize: 58,
        letterSpacing: -0.58,
        lineHeight: 64,
      },
      "saludo-20": { fontFamily: "FiraSans_500Medium", fontSize: 20, lineHeight: 27 },
      "paso-28": { fontFamily: "CrimsonPro_600SemiBold", fontSize: 28, lineHeight: 34 },
      "paso-15": { fontFamily: "FiraSans_400Regular", fontSize: 15, lineHeight: 20 },
      "anillo-80": { fontFamily: "CrimsonPro_600SemiBold", fontSize: 80, lineHeight: 80 },
      "anillo-104": { fontFamily: "CrimsonPro_600SemiBold", fontSize: 104, lineHeight: 104 },
      "anillo-18": { fontFamily: "FiraSans_500Medium", fontSize: 18, lineHeight: 23 },
      "oferta-17": { fontFamily: "FiraSans_500Medium", fontSize: 17, lineHeight: 23 },
      "duracion-15": { fontFamily: "FiraSans_600SemiBold", fontSize: 15, lineHeight: 18 },
      "duracion-17": { fontFamily: "FiraSans_600SemiBold", fontSize: 17, lineHeight: 20 },
      "codigo-tarjeta": {
        fontFamily: "CrimsonPro_600SemiBold",
        fontSize: 28,
        lineHeight: 31,
        letterSpacing: 1.12,
      },
      "codigo-26": {
        fontFamily: "CrimsonPro_600SemiBold",
        fontSize: 26,
        lineHeight: 29,
        letterSpacing: 1.04,
      },
      "codigo-24": {
        fontFamily: "CrimsonPro_600SemiBold",
        fontSize: 24,
        lineHeight: 26,
        letterSpacing: 0.96,
      },
      "codigo-21": {
        fontFamily: "CrimsonPro_600SemiBold",
        fontSize: 21,
        lineHeight: 23,
        letterSpacing: 0.84,
      },
      "pregunta-18": { fontFamily: "FiraSans_500Medium", fontSize: 18, lineHeight: 23 },
      "cuerpo-18": { fontFamily: "FiraSans_400Regular", fontSize: 18, lineHeight: 25 },
      cifra: { fontFamily: "CrimsonPro_600SemiBold", fontSize: 26, lineHeight: 31 },
      destacado: { fontFamily: "FiraSans_600SemiBold", fontSize: 19, lineHeight: 25 },
      "titulo-fila": { fontFamily: "FiraSans_500Medium", fontSize: 16, lineHeight: 22 },
      boton: { fontFamily: "FiraSans_700Bold", fontSize: 19, lineHeight: 23 },
      "boton-chico": { fontFamily: "FiraSans_600SemiBold", fontSize: 14, lineHeight: 17 },
      "boton-contorno": { fontFamily: "FiraSans_600SemiBold", fontSize: 16, lineHeight: 19 },
      cuerpo: { fontFamily: "FiraSans_400Regular", fontSize: 15, lineHeight: 23 },
      compacto: { fontFamily: "FiraSans_400Regular", fontSize: 14, lineHeight: 20 },
      "compacto-600": { fontFamily: "FiraSans_500Medium", fontSize: 14, lineHeight: 20 },
      secundario: { fontFamily: "FiraSans_400Regular", fontSize: 14, lineHeight: 21 },
      etiqueta: {
        fontFamily: "FiraSans_600SemiBold",
        fontSize: 14,
        lineHeight: 17,
        letterSpacing: 1.4,
        textTransform: "uppercase",
      },
      "etiqueta-chica": {
        fontFamily: "FiraSans_600SemiBold",
        fontSize: 12,
        letterSpacing: 1.4,
        lineHeight: 14,
        textTransform: "uppercase",
      },
      pastilla: { fontFamily: "FiraSans_600SemiBold", fontSize: 12, lineHeight: 14 },
      pestana: { fontFamily: "FiraSans_500Medium", fontSize: 14, lineHeight: 17 },
      "pestana-activa": { fontFamily: "FiraSans_600SemiBold", fontSize: 14, lineHeight: 17 },
      enlace: { fontFamily: "FiraSans_600SemiBold", fontSize: 14, lineHeight: 20 },
      "enlace-cuerpo": { fontFamily: "FiraSans_600SemiBold", fontSize: 15, lineHeight: 23 },
      "enlace-secundario": { fontFamily: "FiraSans_600SemiBold", fontSize: 14, lineHeight: 20 },
      pie: { fontFamily: "FiraSans_400Regular", fontSize: 14, lineHeight: 22 },
      "enlace-pie": { fontFamily: "FiraSans_600SemiBold", fontSize: 14, lineHeight: 22 },
    });
  });

  it("never writes under 12 pt", () => {
    const sizes = Object.values(textVariants).map((style) => style.fontSize);

    expect(Math.min(...sizes)).toBe(12);
  });

  it("allows only titles, figures and destacado on 100, 200 or 500", () => {
    expect(largeTextVariants).toEqual([
      "titulo-pagina",
      "titulo-bienvenida",
      "hora-grande",
      "titulo-seccion",
      "titulo-bloque",
      "titulo-lista",
      "hora-tarjeta",
      "hora-lista",
      "cifra-grande",
      "cifra",
      "destacado",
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
      "CrimsonPro_600SemiBold",
      "FiraSans_400Regular",
      "FiraSans_400Regular_Italic",
      "FiraSans_500Medium",
      "FiraSans_600SemiBold",
      "FiraSans_700Bold",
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
