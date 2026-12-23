import { contactLines, describeContact } from "../assistant/assistant-format";
import { contactPhoneLabel, contactWhatsAppHref } from "./contact-list-copy";

// FIX-037: numbers read with their flag, and WhatsApp opens the number's own
// country, not always Bolivia.
describe("phones with a country code in the Staff app", () => {
  it("opens WhatsApp with the stored country code", () => {
    expect(contactWhatsAppHref("+591 70000002")).toBe("https://wa.me/59170000002");
    expect(contactWhatsAppHref("+51 912345678")).toBe("https://wa.me/51912345678");
    expect(contactWhatsAppHref("+54 91123456789")).toBe("https://wa.me/5491123456789");
    expect(contactWhatsAppHref("700 00002")).toBe("https://wa.me/59170000002");
  });

  it("shows the number with its flag beside the email", () => {
    expect(describeContact("+51 912345678", "vale@example.com")).toBe(
      "🇵🇪 +51 912345678 · vale@example.com",
    );
    expect(describeContact(null, "ana@example.com")).toBe("ana@example.com");
  });

  // Walkthrough finding 109: the search results and other staff lists say a
  // stored phone is unusable, as the client file header does (finding 95).
  it("says the phone is incomplete instead of showing unusable digits", () => {
    expect(describeContact("7000004", "sofia@example.com")).toBe(
      "Celular incompleto · sofia@example.com",
    );
    expect(describeContact("  ", "sofia@example.com")).toBe("sofia@example.com");
  });

  // Audit SG-16 (E-S03): the search results put the phone and the email on two lines.
  it("splits the contact into the phone line and the email line", () => {
    expect(contactLines("+591 70123456", "vale@example.com")).toEqual([
      "🇧🇴 +591 70123456",
      "vale@example.com",
    ]);
    expect(contactLines("7000004", "vale@example.com")).toEqual([
      "Celular incompleto",
      "vale@example.com",
    ]);
    expect(contactLines(null, "ana@example.com")).toEqual(["ana@example.com"]);
  });

  // Walkthrough finding 109, the coordinator's Para contactar card: an
  // unusable phone is named and offers no WhatsApp button.
  it("names an incomplete phone on the contact card and offers no WhatsApp", () => {
    expect(contactPhoneLabel("7000004")).toBe("Celular incompleto");
    expect(contactPhoneLabel(null)).toBe("Sin teléfono");
    expect(contactPhoneLabel("+591 70000002")).toBe("🇧🇴 +591 70000002");
    expect(contactWhatsAppHref("7000004")).toBeNull();
    expect(contactWhatsAppHref(null)).toBeNull();
    expect(contactWhatsAppHref("+591 70000002")).toBe("https://wa.me/59170000002");
  });
});
