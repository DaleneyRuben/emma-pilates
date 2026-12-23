import { greeting } from "./contact-words";
import { formatNearDay } from "./display-format";
import type { FirstClassItemDto } from "./generated/models";

/**
 * What the team writes after a first class. A guest is only asked how it felt:
 * no plan is offered to somebody who came for free (owner, 2026-12-23).
 */
export const firstClassMessage = (
  person: Pick<FirstClassItemDto, "name" | "attended" | "origin" | "startsAt">,
  now?: Date,
): string => {
  const hello = greeting(person.name);
  if (!person.attended) {
    return `${hello} Te esperamos ${formatNearDay(person.startsAt, now)} en tu primera clase. ¿Te ayudo a elegir otro horario?`;
  }
  const next =
    person.origin === "guest"
      ? "Si quieres volver, te ayudo a elegir horario."
      : "Si quieres seguir, te cuento los planes.";
  return `${hello} ¿Cómo te sentiste en tu primera clase? ${next}`;
};
