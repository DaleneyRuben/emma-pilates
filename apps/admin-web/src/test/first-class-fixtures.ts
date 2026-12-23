import type { FirstClassItemDto } from "@pilates/api-contracts";
import { http } from "msw";
import { apiUrl, jsonResponse } from "./msw";

export const firstClassPath = "/api/v1/administrator/first-class";

export const firstClassList = (
  items: readonly FirstClassItemDto[],
  month = { came: 0, bought: 0, withoutPlan: 0 },
) =>
  http.get(apiUrl(firstClassPath), () =>
    jsonResponse({
      missed: items.filter((item) => !item.attended),
      came: items.filter((item) => item.attended),
      month,
      totalItems: items.length,
    }),
  );
