import type { PlanEndingDto } from "@pilates/api-contracts";
import { http } from "msw";
import { apiUrl, jsonResponse } from "./msw";

export const plansEndingList = (items: readonly PlanEndingDto[]) =>
  http.get(apiUrl("/api/v1/administrator/plans-ending"), () =>
    jsonResponse({ items, totalItems: items.length }),
  );

export const lucia: PlanEndingDto = {
  clientId: "c1000000-0000-5000-8000-000000000041",
  name: "Lucía Fernández",
  photo: null,
  phone: "+591 70033445",
  planEndsOn: "2026-11-30",
  classesLeft: 2,
  group: "within_7_days",
  discountUntil: null,
};
