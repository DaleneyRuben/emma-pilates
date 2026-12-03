import { fieldTextProps } from "./field-text";

describe("fieldTextProps", () => {
  it("writes in cuerpo, and the empty field's example in the same ink, in italic", () => {
    expect(fieldTextProps("Lucía").style).toEqual({
      color: "#93615D",
      fontFamily: "WorkSans_400Regular",
      fontSize: 15,
    });
    expect(fieldTextProps("").style.fontFamily).toBe("WorkSans_400Regular_Italic");
    expect(fieldTextProps(undefined).placeholderTextColor).toBe("#93615D");
  });

  // Board E-S05: the counted cash is typed as the figure it is.
  it("writes a counted amount in cifra-grande", () => {
    expect(fieldTextProps("510", "cifra-grande").style).toEqual({
      color: "#93615D",
      fontFamily: "Lora_500Medium",
      fontSize: 34,
    });
    expect(fieldTextProps("", "cifra-grande").style.fontFamily).toBe("Lora_500Medium");
  });

  // Audit E12 (kit `field` with its icon): a search's example stands upright.
  it("keeps a search's example upright", () => {
    expect(fieldTextProps("", "search").style.fontFamily).toBe("WorkSans_400Regular");
    expect(fieldTextProps("Lu", "search").style.fontFamily).toBe("WorkSans_400Regular");
  });
});
