import {
  firstClassMessage,
  formatListDate,
  type FirstClassItemDto,
} from "@pilates/api-contracts";
import { whatsAppHref } from "../contact-alerts/contact-alert-copy";

export const personasNuevas = (count: number): string =>
  `${count} ${count === 1 ? "persona nueva" : "personas nuevas"}`;

/** «Invitada de Mariana Quiroga · Reformer con Daniela Ortiz, jue 26 nov». */
export const firstClassLine = (person: FirstClassItemDto): string => {
  const origin =
    person.origin === "single_class"
      ? "Clase suelta"
      : person.hostName === null
        ? "Invitada"
        : `Invitada de ${person.hostName}`;
  return `${origin} · ${person.classTypeName} con ${person.trainerName}, ${formatListDate(person.startsAt)}`;
};

/** WhatsApp with the message written; null without a usable phone. */
export const firstClassWhatsAppHref = (
  person: FirstClassItemDto,
): string | null => whatsAppHref(person.phone, firstClassMessage(person));
