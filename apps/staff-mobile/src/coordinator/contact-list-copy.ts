import {
  formatListDate,
  type LoggedClientContactDto,
  type LoggedClientContactDtoOutcome,
} from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  isCompletePhone,
  phoneWithFlag,
  whatsAppHref,
} from "@pilates/mobile-core";

/** The reason, the order and the message are the web's too. */
export { contactRowLine, sortContactAlerts } from "@pilates/api-contracts";

/** «tel:+59170011001», the WhatsApp link's digits (FIX-037 keeps her own code). */
export const callHref = (whatsApp: string): string =>
  `tel:+${whatsApp.replace("https://wa.me/", "")}`;

// Walkthrough finding 109: an unusable phone is named, never dialled.
export const contactPhoneLabel = (phone: string | null): string => {
  if (phone === null || phone.trim() === "") return "Sin teléfono";
  return isCompletePhone(phone) ? phoneWithFlag(phone) : "Celular incompleto";
};

/** WhatsApp to a usable phone, with its message when given; the web shares it. */
export const contactWhatsAppHref = whatsAppHref;

/**
 * E-K03 / K03a / C14a: why there is no WhatsApp for her, or null when her
 * phone works. With no phone the sheet reads «Sin teléfono» over «Háblale en
 * el estudio.»; the ficha joins them into one line.
 */
export const contactUnreachable = (
  phone: string | null,
): { kind: "none" } | { kind: "incomplete"; line: string } | null => {
  if (phone === null || phone.trim() === "") return { kind: "none" };
  if (isCompletePhone(phone)) return null;
  return { kind: "incomplete", line: `Celular ${phone.trim()} incompleto: háblale en el estudio.` };
};

/** E-K07: the «¿Qué pasó?» chips, in the board's order. */
export const contactOutcomeLabels: Record<LoggedClientContactDtoOutcome, string> = {
  responded: "Respondió",
  no_answer: "No respondió",
  will_renew: "Va a renovar",
  not_interested: "No le interesa",
  will_book: "Va a reservar",
};

/** E-K04: «Contacto anotado · Va a renovar». */
export const contactLoggedTitle = (outcome: LoggedClientContactDtoOutcome): string =>
  `Contacto anotado · ${contactOutcomeLabels[outcome]}`;

const contactDay = (contact: LoggedClientContactDto): string =>
  formatListDate(boliviaCivilDate(new Date(contact.contactedAt)));

/** E-C14: «Respondió · jue 19 nov · Ana Méndez». */
export const contactEntryLine = (contact: LoggedClientContactDto): string =>
  [contactOutcomeLabels[contact.outcome], contactDay(contact), contact.contactedByName]
    .filter((part): part is string => part !== null && part !== "")
    .join(" · ");

/** E-C16: «jue 19 nov · Respondió». */
export const contactHistoryTitle = (contact: LoggedClientContactDto): string =>
  `${contactDay(contact)} · ${contactOutcomeLabels[contact.outcome]}`;

/** E-C16: the note in «», or nothing. */
export const contactNoteQuote = (note: string | null): string | null =>
  note === null || note.trim() === "" ? null : `«${note.trim()}»`;

/** E-C16: «3 contactos». */
export const contactCountLabel = (count: number): string =>
  count === 1 ? "1 contacto" : `${count} contactos`;

/** «Carla», for the K08 banner. */
export const firstNameOf = (name: string): string => name.trim().split(/\s+/)[0] ?? name;
