import { type FirstClassItemDto, formatListDate } from "@pilates/api-contracts";

const cameOn = ({ attended, startsAt }: Pick<FirstClassItemDto, "attended" | "startsAt">) =>
  `${attended ? "Vino" : "Faltó"} el ${formatListDate(startsAt)}`;

/** The row: «Faltó el jue 26 nov · Invitada». */
export const firstClassRowLine = (
  person: Pick<FirstClassItemDto, "attended" | "origin" | "startsAt">,
): string => `${cameOn(person)} · ${person.origin === "guest" ? "Invitada" : "Clase suelta"}`;

/** Her sheet: «Faltó el jue 26 nov · Reformer con Daniela Ortiz». */
export const firstClassSheetLine = (
  person: Pick<FirstClassItemDto, "attended" | "classTypeName" | "startsAt" | "trainerName">,
): string => `${cameOn(person)} · ${person.classTypeName} con ${person.trainerName}`;
