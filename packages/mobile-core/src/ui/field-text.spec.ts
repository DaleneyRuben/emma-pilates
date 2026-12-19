import { fieldTextProps } from "./field-text";

describe("fieldTextProps", () => {
  it("writes in cuerpo, and the empty field's example in the same ink, in italic", () => {
    expect(fieldTextProps("Lucía").style).toEqual({
      color: "#4A4A4A",
      fontFamily: "FiraSans_400Regular",
      fontSize: 15,
    });
    expect(fieldTextProps("").style.fontFamily).toBe("FiraSans_400Regular_Italic");
    expect(fieldTextProps(undefined).placeholderTextColor).toBe("#4A4A4A");
  });

  // Board E-S05: the counted cash is typed as the figure it is.
  it("writes a counted amount in cifra-grande", () => {
    expect(fieldTextProps("510", "cifra-grande").style).toEqual({
      color: "#4A4A4A",
      fontFamily: "Oranienbaum_400Regular",
      fontSize: 38,
    });
    expect(fieldTextProps("", "cifra-grande").style.fontFamily).toBe("Oranienbaum_400Regular");
  });

  // Audit E12 (kit `field` with its icon): a search's example stands upright.
  it("keeps a search's example upright", () => {
    expect(fieldTextProps("", "search").style.fontFamily).toBe("FiraSans_400Regular");
    expect(fieldTextProps("Lu", "search").style.fontFamily).toBe("FiraSans_400Regular");
  });
});
