import {
  type DayOffDto,
  formatListDate,
  type ListAdminEvaluationsParams,
} from "@pilates/api-contracts";
import { addCivilDays } from "@pilates/mobile-core";

import { freezeDays, freezeRange } from "./freeze-format";

export const daysOffCount = (dayOff: DayOffDto) => freezeDays(dayOff.startsOn, dayOff.endsOn);

/** «del lun 14 al mié 16 dic», or «el lun 14 dic» for a single day. */
const daysOffSpan = ({ endsOn, startsOn }: DayOffDto) =>
  startsOn === endsOn ? `el ${formatListDate(startsOn)}` : `del ${freezeRange(startsOn, endsOn)}`;

/** E-D44: «Pide días libres del lun 14 al mié 16 dic (3 días)»; «Pidió …» once decided. */
export function daysOffRequestLine(dayOff: DayOffDto): string {
  const verb = dayOff.state === "pending" ? "Pide" : "Pidió";
  return `${verb} días libres ${daysOffSpan(dayOff)} (${daysOffCount(dayOff)})`;
}

/** E-D44a: «Del lun 14 al mié 16 dic» beside «3 días»; «El lun 14 dic» for one. */
export const daysOffRange = (dayOff: DayOffDto) => {
  const span = daysOffSpan(dayOff);
  return span.charAt(0).toUpperCase() + span.slice(1);
};

/** La Paz midnight (UTC−4, no daylight saving) of a civil date, as an instant. */
const laPazMidnight = (civilDate: string) => `${civilDate}T04:00:00.000Z`;

/** Her Evaluations on the days asked: from the first day's start to the day after the last. */
export function affectedEvaluationsParams(dayOff: DayOffDto): ListAdminEvaluationsParams {
  return {
    nutritionistStaffMemberId: dayOff.nutritionistStaffMemberId,
    from: laPazMidnight(dayOff.startsOn),
    until: laPazMidnight(addCivilDays(dayOff.endsOn, 1)),
    pageSize: 100,
  };
}

/** Where a decided request stands (design principles glossary: «Aprobado»). */
export const daysOffStateLabel = (dayOff: DayOffDto) =>
  dayOff.state === "approved"
    ? "Aprobado"
    : dayOff.state === "rejected"
      ? "Rechazado"
      : "Pendiente";

const decisionRefusals: Readonly<Record<string, string>> = {
  day_off_decided: "Este pedido ya fue decidido.",
  day_off_not_found: "Este pedido ya no existe.",
  day_off_over: "Esos días ya pasaron.",
};

/** A refused approval or rejection, by the API's problem code. */
export const daysOffRefusal = (code: string | null) =>
  (code === null ? undefined : decisionRefusals[code]) ?? "No pudimos guardar la decisión.";
