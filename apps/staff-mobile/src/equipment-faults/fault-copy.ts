import { formatListDate, type EquipmentIssueDto } from "@pilates/api-contracts";
import { boliviaCivilDate, formatStartTime } from "@pilates/mobile-core";

const damaged = (quantity: number) => `${quantity} ${quantity === 1 ? "dañado" : "dañados"}`;

/** E-H06: «Reformer 2» for a unit, «Balones · 1 dañado» for a count. */
export const faultTitle = (issue: EquipmentIssueDto): string =>
  issue.equipmentNumber === null
    ? `${issue.typeName} · ${damaged(issue.quantity ?? 1)}`
    : `${issue.typeName} ${issue.equipmentNumber}`;

/** «del Reformer 2» or «de Balones», as the sheet and the notice say it. */
export const faultOf = (issue: EquipmentIssueDto): string =>
  issue.equipmentNumber === null
    ? `de ${issue.typeName}`
    : `del ${issue.typeName} ${issue.equipmentNumber}`;

/** «hoy 10:42», «ayer 18:15», or «mar 24 nov» further back. */
export function faultWhen(instant: string, now: Date = new Date()): string {
  const day = boliviaCivilDate(new Date(instant));
  const today = boliviaCivilDate(now);
  const yesterday = boliviaCivilDate(new Date(now.getTime() - 24 * 60 * 60_000));
  if (day === today) return `hoy ${formatStartTime(instant)}`;
  if (day === yesterday) return `ayer ${formatStartTime(instant)}`;
  return formatListDate(instant);
}

/** E-H10: «Resuelta por Ana Méndez · mié 25 nov» or «Dada de baja por …». */
export const faultOutcome = (issue: EquipmentIssueDto): string | null =>
  issue.resolvedAt === null
    ? null
    : `${issue.writtenOff ? "Dada de baja" : "Resuelta"} por ${issue.resolvedByName ?? ""} · ${faultWhen(issue.resolvedAt)}`;

/** E-H08: what changes once the fault is resolved. */
export const resolveNote = (issue: EquipmentIssueDto): string =>
  issue.equipmentNumber === null
    ? "Vuelven a contar como que se pueden usar."
    : `El ${issue.typeName} ${issue.equipmentNumber} vuelve a contar como disponible para las clases, salvo que tenga otra falla abierta que lo deje fuera de servicio.`;

/** E-H03, E-D01: «2 abiertas» at the end of the entry row. */
export const openLabel = (count: number | undefined): string | undefined =>
  count === undefined || count === 0
    ? undefined
    : `${count} ${count === 1 ? "abierta" : "abiertas"}`;
