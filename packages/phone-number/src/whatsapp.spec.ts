import { whatsAppHref } from "./whatsapp";

describe("whatsAppHref", () => {
  it("opens the chat of the number's own country", () => {
    expect(whatsAppHref("+591 70000002")).toBe("https://wa.me/59170000002");
    expect(whatsAppHref("+51 912345678")).toBe("https://wa.me/51912345678");
    expect(whatsAppHref("+54 91123456789")).toBe("https://wa.me/5491123456789");
    expect(whatsAppHref("700 00002")).toBe("https://wa.me/59170000002");
  });

  it("leaves the message written", () => {
    expect(whatsAppHref("+591 70000002", "Hola, Inés. ¿Vienes?")).toBe(
      "https://wa.me/59170000002?text=Hola%2C%20In%C3%A9s.%20%C2%BFVienes%3F",
    );
  });

  it("opens nothing without a usable mobile", () => {
    expect(whatsAppHref("7000004")).toBeNull();
    expect(whatsAppHref("  ")).toBeNull();
    expect(whatsAppHref(null)).toBeNull();
  });
});
