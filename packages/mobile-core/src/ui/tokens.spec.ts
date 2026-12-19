import { brand, colors, radii, rosa, shadows, surfaces } from "./tokens";

// Brand Book 1.7.0 (follow-ups 344j–344q, owner 2026-12-19).
describe("Brand Book 1.7.0 tokens", () => {
  it("names the Brand Book palette", () => {
    expect(brand).toMatchObject({
      arena: "#D8C9BB",
      cacao: "#6A4643",
      destructivo: "#A04640",
      marfil: "#FAF7F2",
      outline: "#C8A09D",
      plomo: "#4A4A4A",
      rosaEmpolvado: "#DABDB8",
      rosaProfundo: "#93615D",
      tint: "#EFE1DD",
      white: "#FFFDFA",
    });
    expect(rosa[600]).toBe("#93615D");
  });

  it("writes all text in Plomo on Marfil", () => {
    expect(colors.background).toBe("#FAF7F2");
    for (const key of ["text", "textSecondary", "textMuted", "textSubtle"] as const) {
      expect(colors[key]).toBe("#4A4A4A");
    }
  });

  it("keeps Rosa profundo for the primary button with a white label", () => {
    expect(colors.primary).toBe("#93615D");
    expect(colors.onPrimary).toBe("#FFFFFF");
  });

  it("draws the main card Rosa empolvado with rosa cacao text", () => {
    expect(colors.emphasis).toBe("#DABDB8");
    expect(colors.onEmphasis).toBe("#6A4643");
    expect(surfaces.emphasis).toEqual({ backgroundColor: "#DABDB8", borderRadius: 24 });
  });

  it("draws Rosa empolvado dividers and Plomo field outlines", () => {
    expect(colors.divider).toBe("#DABDB8");
    expect(colors.hairline).toBe("#DABDB8");
    expect(colors.fieldBorder).toBe("#4A4A4A");
    expect(colors.borderStrong).toBe("#C8A09D");
    expect(colors.border).toBe("#C8A09D");
  });

  it("keeps the brick for errors and the Plomo veil behind sheets", () => {
    expect(colors.error).toBe("#A04640");
    expect(colors.scrim).toBe("rgba(74,74,74,0.5)");
  });
});

describe("1.7.0 surfaces", () => {
  it("keeps the radii", () => {
    expect(radii.card).toBe(20);
    expect(radii.hero).toBe(24);
    expect(radii.cell).toBe(14);
    expect(radii.band).toBe(28);
  });

  it("flattens white cards onto Marfil with a line above and below", () => {
    expect(surfaces.card).toEqual({
      backgroundColor: "transparent",
      borderBottomWidth: 1,
      borderColor: "#DABDB8",
      borderRadius: 0,
      borderTopWidth: 1,
    });
  });

  it("outlines the plan summary card", () => {
    expect(surfaces.outlined).toEqual({
      backgroundColor: "#FFFDFA",
      borderColor: "#DABDB8",
      borderRadius: 20,
      borderWidth: 1,
    });
  });

  it("drops every shadow but the tab bar's", () => {
    for (const key of [
      "button",
      "card",
      "hero",
      "floating",
      "disc",
      "footer",
      "sheet",
      "toast",
    ] as const) {
      expect(shadows[key]).toEqual({});
    }
    expect(shadows.tabBar.boxShadow).toBe("0 8px 22px -8px rgba(74,74,74,0.55)");
  });
});
