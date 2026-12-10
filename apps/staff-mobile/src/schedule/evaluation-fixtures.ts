import { boliviaCivilDate } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { adminEvaluation } from "../test-support/usability-fixtures";
import { classRosterRoutes } from "./class-roster-fixtures";

/** E-H14/H15: the day's evaluations in Horario and one evaluation's detail. */
export const today = boliviaCivilDate(new Date());
const at = (time: string) => new Date(`${today}T${time}:00.000-04:00`).toISOString();

export const evaluationsPath = "/api/v1/administrator/evaluations";

export const isabel = adminEvaluation({
  evaluationId: "evaluation-isabel",
  clientId: "client-isabel",
  clientName: "Isabel Arce",
  nutritionistName: "Gabriela Rojas",
  startsAt: at("10:30"),
  endsAt: at("11:15"),
  kind: "first",
  coverage: "paid",
  clientPhone: "+591 7 123 4567",
  planName: "Paquete de 12 clases",
  planEndsOn: "2026-12-26",
});

export const sofiaEvaluation = adminEvaluation({
  evaluationId: "evaluation-sofia",
  clientId: "client-sofia",
  clientName: "Sofía Guzmán",
  nutritionistName: "Gabriela Rojas",
  startsAt: at("16:00"),
  endsAt: at("16:45"),
  kind: "follow_up",
  coverage: "included",
  clientPhone: "+591 7 765 4321",
  planName: "Trimestral 36 clases",
  planEndsOn: "2026-12-31",
});

export const evaluationPage = (items: readonly unknown[]) =>
  jsonResponse({ items, page: 1, pageSize: 100, totalItems: items.length });

type Route = (init?: RequestInit) => Response;

export function evaluationRoutes(
  profile: unknown,
  items: readonly unknown[],
  extra: Record<string, Route> = {},
): Record<string, Route> {
  return classRosterRoutes(profile, { [evaluationsPath]: () => evaluationPage(items), ...extra });
}
