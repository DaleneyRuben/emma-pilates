import {
  formatListDate,
  type ContactAlertItemDto,
  type ContactAlertItemDtoReasonsItem,
  type LoggedClientContactDto,
  type LoggedClientContactDtoOutcome,
} from "@pilates/api-contracts";
import { boliviaCivilDate, isCompletePhone, phoneWithFlag } from "@pilates/mobile-core";

/**
 * Design principles §3.7 and OQ-20 (a): a new Client's reason after «Nueva»,
 * in this order when she has several.
 */
export const contactAlertReasons: Record<ContactAlertItemDtoReasonsItem, string> = {
  no_booking_7_days: "7 días sin reservar",
  fewer_than_2_classes_by_day_15: "pocas clases en 15 días",
  fewer_than_4_classes_in_first_30_days: "pocas clases este mes",
};

export const whatsAppHref = (phone: string): string | null => {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 0) return null;
  // FIX-037: a stored «+<code> <digits>» keeps its own country.
  const withCountry =
    phone.trim().startsWith("+") || digits.startsWith("591") ? digits : `591${digits}`;
  return `https://wa.me/${withCountry}`;
};

/** «tel:+59170011001», the WhatsApp link's digits (FIX-037 keeps her own code). */
export const callHref = (whatsApp: string): string =>
  `tel:+${whatsApp.replace("https://wa.me/", "")}`;

// Walkthrough finding 109: an unusable phone is named, never dialled.
export const contactPhoneLabel = (phone: string | null): string => {
  if (phone === null || phone.trim() === "") return "Sin teléfono";
  return isCompletePhone(phone) ? phoneWithFlag(phone) : "Celular incompleto";
};

export const contactWhatsAppHref = (phone: string | null): string | null =>
  phone !== null && isCompletePhone(phone) ? whatsAppHref(phone) : null;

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

const reasonOrder = Object.keys(contactAlertReasons) as ContactAlertItemDtoReasonsItem[];

const has = (item: ContactAlertItemDto, reason: string): boolean =>
  (item.planReasons ?? []).some((planReason) => planReason === reason);

// OQ-20 (a): 0 a plan about to end, 1 a new Client, 2 a plan that ended.
const urgency = (item: ContactAlertItemDto): 0 | 1 | 2 => {
  if (has(item, "plan_ends_within_5_days")) return 0;
  if (item.reasons.length > 0 || !has(item, "plan_expired_not_renewed")) return 1;
  return 2;
};

const planDate = (item: ContactAlertItemDto): string =>
  item.planEndsOn === null || item.planEndsOn === undefined ? "" : formatListDate(item.planEndsOn);

/** E-K01: the row's one line, her most urgent reason. */
export const contactRowLine = (item: ContactAlertItemDto): string => {
  const level = urgency(item);
  const date = planDate(item);
  if (level === 0) return date === "" ? "Su plan vence pronto" : `Vence el ${date}`;
  if (level === 2) return date === "" ? "Su plan venció" : `Venció el ${date}`;
  const first = reasonOrder.find((reason) => item.reasons.includes(reason));
  return first === undefined ? "Nueva" : `Nueva · ${contactAlertReasons[first]}`;
};

/**
 * OQ-20 (a): the plan ending soonest first, then the new Clients (the earliest
 * start first), then the plans that ended (the latest first).
 */
export const sortContactAlerts = (items: readonly ContactAlertItemDto[]): ContactAlertItemDto[] =>
  [...items].sort((a, b) => {
    const level = urgency(a) - urgency(b);
    if (level !== 0) return level;
    const ends = (a.planEndsOn ?? "").localeCompare(b.planEndsOn ?? "");
    if (urgency(a) === 0 && ends !== 0) return ends;
    if (urgency(a) === 2 && ends !== 0) return -ends;
    return a.startedOn.localeCompare(b.startedOn) || a.name.localeCompare(b.name, "es");
  });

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
