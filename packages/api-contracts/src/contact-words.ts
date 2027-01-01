import { formatListDate } from "./display-format";
import type {
  ContactAlertItemDto,
  ContactAlertItemDtoReasonsItem,
  LoggedClientContactDtoOutcome,
  PlanEndingDto,
} from "./generated/models";

/** «Carla»: the first word of a name, with a capital letter; "" without one. */
export const givenName = (name: string | null | undefined): string => {
  const first = (name ?? "").trim().split(/\s+/)[0] ?? "";
  return first.charAt(0).toLocaleUpperCase("es") + first.slice(1);
};

/** «Hola, Carla.»; «Hola.» without a name. */
export const greeting = (name: string | null | undefined): string => {
  const first = givenName(name);
  return first === "" ? "Hola." : `Hola, ${first}.`;
};

/**
 * Design principles §3.7 and OQ-20 (a): a new Client's reason after «Nueva»,
 * in this order when she has several.
 */
export const contactAlertReasons: Record<
  ContactAlertItemDtoReasonsItem,
  string
> = {
  no_booking_7_days: "7 días sin reservar",
  fewer_than_2_classes_by_day_15: "pocas clases en 15 días",
  fewer_than_4_classes_in_first_30_days: "pocas clases este mes",
};

const reasonOrder = Object.keys(
  contactAlertReasons,
) as ContactAlertItemDtoReasonsItem[];

const has = (item: ContactAlertItemDto, reason: string): boolean =>
  (item.planReasons ?? []).some((planReason) => planReason === reason);

const mainReason = (
  item: ContactAlertItemDto,
): ContactAlertItemDtoReasonsItem | undefined =>
  reasonOrder.find((reason) => item.reasons.includes(reason));

// OQ-20 (a): 0 a plan about to end, 1 a new Client, 2 a plan that ended.
const urgency = (item: ContactAlertItemDto): 0 | 1 | 2 => {
  if (has(item, "plan_ends_within_5_days")) return 0;
  if (item.reasons.length > 0 || !has(item, "plan_expired_not_renewed"))
    return 1;
  return 2;
};

const planDate = (item: ContactAlertItemDto): string =>
  item.planEndsOn === null || item.planEndsOn === undefined
    ? ""
    : formatListDate(item.planEndsOn);

/** E-K01: the row's one line, her most urgent reason. */
export const contactRowLine = (item: ContactAlertItemDto): string => {
  const level = urgency(item);
  const date = planDate(item);
  if (level === 0)
    return date === "" ? "Su plan vence pronto" : `Vence el ${date}`;
  if (level === 2) return date === "" ? "Su plan venció" : `Venció el ${date}`;
  const first = mainReason(item);
  if (first === undefined) return "Nueva";
  // After her first 90 days she is no longer new; an older server leaves it out.
  return item.isNew === false
    ? contactAlertReasons[first].replace(/^./, (letter) => letter.toUpperCase())
    : `Nueva · ${contactAlertReasons[first]}`;
};

/**
 * OQ-20 (a): the plan ending soonest first, then the new Clients (the earliest
 * start first), then the plans that ended (the latest first).
 */
export const sortContactAlerts = (
  items: readonly ContactAlertItemDto[],
): ContactAlertItemDto[] =>
  [...items].sort((a, b) => {
    const level = urgency(a) - urgency(b);
    if (level !== 0) return level;
    const ends = (a.planEndsOn ?? "").localeCompare(b.planEndsOn ?? "");
    if (urgency(a) === 0 && ends !== 0) return ends;
    if (urgency(a) === 2 && ends !== 0) return -ends;
    return (
      a.startedOn.localeCompare(b.startedOn) ||
      a.name.localeCompare(b.name, "es")
    );
  });

const offers: Record<ContactAlertItemDtoReasonsItem, string> = {
  no_booking_7_days: "¿Te ayudo a encontrar un horario esta semana?",
  fewer_than_2_classes_by_day_15:
    "¿Qué días te quedan mejor? Te ayudo a reservar tus próximas clases.",
  fewer_than_4_classes_in_first_30_days:
    "¿Te ayudo a dejar reservadas tus clases de la próxima semana?",
};

/** What a message about a plan that ends on `endsOn` says. */
const endsLine = (endsOn: string): string =>
  `Tu plan vence el ${formatListDate(endsOn)}. ¿Te ayudo a renovarlo?`;

const noClassesLine =
  "Ya no te quedan clases en tu plan. ¿Te ayudo a renovarlo?";

/** «Hola, Carla. Soy Ana, de Emma Pilates Studio. …», whoever is missing. */
const signed = (
  name: string,
  sender: string | null | undefined,
  text: string,
): string => {
  const from = givenName(sender);
  const who = from === "" ? "Te escribimos" : `Soy ${from},`;
  return `${greeting(name)} ${who} de Emma Pilates Studio. ${text}`;
};

/**
 * TX12: what WhatsApp opens with for somebody on the follow-up, by her most
 * urgent reason. Null when she never had a plan to speak of, or it ended and
 * she does not want promotions. Never her health, an amount, or that she stopped coming.
 */
export const contactAlertMessage = (
  item: ContactAlertItemDto,
  sender: string | null | undefined,
  now: Date = new Date(),
): string | null => {
  // Bolivia is UTC-4 all year.
  const today = new Date(now.getTime() - 4 * 3_600_000)
    .toISOString()
    .slice(0, 10);
  const ended = typeof item.planEndsOn === "string" && item.planEndsOn < today;
  if (ended || has(item, "plan_expired_not_renewed")) {
    if (item.promotionsRefused === true) return null;
    const date = planDate(item);
    return signed(
      item.name,
      sender,
      `Tu plan venció${date === "" ? "" : ` el ${date}`}. ¿Te ayudo a renovarlo?`,
    );
  }
  if (item.classesLeft === 0) {
    return typeof item.planEndsOn === "string"
      ? signed(item.name, sender, noClassesLine)
      : null;
  }
  if (has(item, "plan_ends_within_5_days")) {
    return item.planEndsOn === null || item.planEndsOn === undefined
      ? null
      : signed(item.name, sender, endsLine(item.planEndsOn));
  }
  const reason = mainReason(item);
  if (reason === undefined) return null;
  return signed(item.name, sender, offers[reason]);
};

/** The same for «Por vencer», where every plan is still running. */
export const planEndingMessage = (
  item: Pick<PlanEndingDto, "classesLeft" | "name" | "planEndsOn">,
  sender: string | null | undefined,
): string =>
  signed(
    item.name,
    sender,
    item.classesLeft === 0 ? noClassesLine : endsLine(item.planEndsOn),
  );

/** E-K07: the «¿Qué pasó?» chips, in the board's order. */
export const contactOutcomeLabels: Record<
  LoggedClientContactDtoOutcome,
  string
> = {
  responded: "Respondió",
  no_answer: "No respondió",
  will_renew: "Va a renovar",
  not_interested: "No le interesa",
  will_book: "Va a reservar",
};

/** E-K04: «Contacto anotado · Va a renovar». */
export const contactLoggedTitle = (
  outcome: LoggedClientContactDtoOutcome,
): string => `Contacto anotado · ${contactOutcomeLabels[outcome]}`;
