import { firstClassItem, unfinishedPurchase } from "../../test-support/usability-fixtures";
import { homeOrder, purchaseHomeLine, purchaseRowLine, purchaseSheetLine } from "./purchase-copy";

// 10:00 in La Paz.
const now = new Date("2026-12-23T14:00:00.000Z");
const withPhoto = unfinishedPurchase();
const noPhoto = unfinishedPurchase({ contactable: false, hasReceipt: false });
const closed = { expiresAt: "2026-12-22T22:20:00.000Z", open: false, contactable: true };

describe("an unfinished purchase in words", () => {
  it("says when it closes or closed", () => {
    expect(purchaseRowLine(withPhoto, now)).toBe("Se cierra hoy a las 19:35");
    expect(purchaseRowLine({ ...withPhoto, ...closed }, now)).toBe("Se cerró ayer a las 18:20");
  });

  it.each([
    [withPhoto, "Subió la foto y falta enviarla. Su compra se cierra hoy a las 19:35."],
    [
      { ...withPhoto, ...closed },
      "Subió la foto y no la envió. Su compra se cerró ayer a las 18:20.",
    ],
    [
      noPhoto,
      "No subió la foto. Su compra se cierra hoy a las 19:35. Escríbele después de esa hora.",
    ],
    [{ ...noPhoto, ...closed }, "No subió la foto. Su compra se cerró ayer a las 18:20."],
  ])("explains it in her sheet", (purchase, line) => {
    expect(purchaseSheetLine(purchase, now)).toBe(line);
  });

  it("shortens it for Inicio", () => {
    expect(purchaseHomeLine(withPhoto, now)).toBe("Falta enviar su comprobante · hoy 19:35");
    expect(purchaseHomeLine({ ...withPhoto, ...closed }, now)).toBe(
      "No envió su comprobante · ayer 18:20",
    );
  });

  it("puts who uploaded the photo first, then the follow-up, the first class and the others", () => {
    const person = firstClassItem();
    expect(homeOrder([withPhoto, noPhoto], ["carla"], [person])).toEqual([
      { kind: "purchase", purchase: withPhoto },
      { alert: "carla", kind: "alert" },
      { kind: "first-class", person },
      { kind: "purchase", purchase: noPhoto },
    ]);
  });
});
