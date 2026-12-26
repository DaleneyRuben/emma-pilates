import { formatListDate, type FirstClassItemDto } from "@pilates/api-contracts";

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
