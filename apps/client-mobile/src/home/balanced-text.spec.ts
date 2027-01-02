import { balancedText } from "./balanced-text";

/** Where it may break: the plain spaces left. */
const lines = (text: string) => {
  const cut = balancedText(text).lastIndexOf(" ");
  return [text.slice(0, cut), text.slice(cut + 1)];
};

describe("balancedText", () => {
  it.each([
    ["Elige tu plan y", "empieza a moverte"],
    ["Tu clase gratis", "de invitada"],
    ["El monto del comprobante", "no coincide con el plan."],
  ])("breaks «%s | %s» as the boards", (first, second) => {
    expect(lines(`${first} ${second}`)).toEqual([first, second]);
  });

  it("leaves a long text and a single word as they are", () => {
    const long = "El comprobante no muestra la fecha ni el nombre de la persona que hizo el pago.";
    expect(balancedText(long)).toBe(long);
    expect(balancedText("Listo")).toBe("Listo");
  });

  it("holds a longer second half where the box has the room", () => {
    const cut = balancedText("Renueva antes del jue 4 mar y mantienes tu 15 % de descuento.", 34);
    expect(cut.slice(0, cut.lastIndexOf(" ")).replaceAll("\u00a0", " ")).toBe(
      "Renueva antes del jue 4 mar y",
    );
  });

  // UI audit: the cut may not part a date or a figure.
  it("cuts beside a date, never inside it", () => {
    expect(balancedText("Empieza el lun 4 ene")).toBe("Empieza el lun\u00a04\u00a0ene");
  });
});
