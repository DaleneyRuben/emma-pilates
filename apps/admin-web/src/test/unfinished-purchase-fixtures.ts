import type { UnfinishedPurchaseDto } from "@pilates/api-contracts";
import { http } from "msw";
import { apiUrl, jsonResponse } from "./msw";

export const unfinishedPurchasesPath =
  "/api/v1/administrator/unfinished-purchases";

export const unfinishedPurchaseList = (items: UnfinishedPurchaseDto[]) =>
  http.get(apiUrl(unfinishedPurchasesPath), () =>
    jsonResponse({ items, totalItems: items.length }),
  );
