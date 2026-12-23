import {
  compras,
  deadlineLine,
  purchaseWhatsAppHref,
} from "./unfinished-purchase-copy";

// 10:00 in La Paz.
const now = new Date("2026-12-23T14:00:00.000Z");

const purchase = {
  name: "Brenda Aliaga",
  phone: "+591 70000021",
  classAllowance: 12,
  hasReceipt: true,
  open: true,
  contactable: true,
  expiresAt: "2026-12-23T23:35:00.000Z",
};

describe("«Compras sin terminar» in words", () => {
  it("counts purchases", () => {
    expect(compras(0)).toBe("0 compras");
    expect(compras(1)).toBe("1 compra");
    expect(compras(5)).toBe("5 compras");
  });

  it.each([
    [{}, "Su compra se cierra hoy a las 19:35"],
    [
      { expiresAt: "2026-12-24T13:05:00.000Z" },
      "Su compra se cierra mañana a las 09:05",
    ],
    [
      { hasReceipt: false, contactable: false },
      "Su compra se cierra hoy a las 19:35. Escríbele después de esa hora.",
    ],
    [
      { open: false, expiresAt: "2026-12-22T22:20:00.000Z" },
      "Su compra se cerró ayer a las 18:20",
    ],
    [
      { open: false, expiresAt: "2026-12-21T22:20:00.000Z" },
      "Su compra se cerró el lun 21 dic a las 18:20",
    ],
  ])("says when it closes or closed: %o", (change, words) => {
    expect(deadlineLine({ ...purchase, ...change }, now)).toBe(words);
  });

  it("writes the message for who uploaded the photo", () => {
    const href = purchaseWhatsAppHref(purchase) ?? "";

    expect(href.startsWith("https://wa.me/59170000021?text=")).toBe(true);
    expect(new URL(href).searchParams.get("text")).toBe(
      "Hola, Brenda. Falta enviar tu comprobante. Abre tu compra, elige la foto otra vez y toca “Enviar comprobante”. ¿Te ayudo?",
    );
  });

  it("asks who uploaded the photo whether she paid, once it closed", () => {
    const href = purchaseWhatsAppHref({ ...purchase, open: false });
    expect(new URL(href ?? "").searchParams.get("text")).toBe(
      "Hola, Brenda. Tu compra se cerró antes de que enviaras tu comprobante. Si ya pagaste, respóndeme y lo resolvemos.",
    );
  });

  it("writes the message for who uploaded nothing", () => {
    const href = purchaseWhatsAppHref({
      ...purchase,
      name: "Paola Rivero",
      hasReceipt: false,
    });

    expect(new URL(href ?? "").searchParams.get("text")).toBe(
      "Hola, Paola. ¿Te ayudo con tu plan de 12 clases? Puedes comprarlo en la app o pagarlo en el estudio.",
    );
  });

  it("has no link without a usable phone, or before she may be written to", () => {
    expect(purchaseWhatsAppHref({ ...purchase, phone: null })).toBeNull();
    expect(purchaseWhatsAppHref({ ...purchase, phone: "+591 700" })).toBeNull();
    expect(
      purchaseWhatsAppHref({ ...purchase, contactable: false }),
    ).toBeNull();
  });
});
