import {
  getGetAssistantClientOverviewQueryKey,
  getGetTodayCashCloseQueryKey,
  getListClientSalesQueryKey,
  getListStaffInvoicesQueryKey,
  getSearchAssistantClientsQueryKey,
} from "@pilates/api-contracts";
import { QueryClient } from "@tanstack/react-query";

import { refreshClientAfterSale } from "./refresh-client-after-sale";

// Tester BUG5/5c: after any sale her ficha, «Ventas» and the search behind it read again.
describe("refreshing a Client after a sale", () => {
  it("marks her ficha, sales and the client search stale, and no one else's", async () => {
    const queryClient = new QueryClient();
    const keys = {
      overview: getGetAssistantClientOverviewQueryKey("client-lucia"),
      sales: getListClientSalesQueryKey("client-lucia"),
      search: getSearchAssistantClientsQueryKey({ query: "luc" }),
      other: getGetAssistantClientOverviewQueryKey("client-mariana"),
    };
    for (const key of Object.values(keys)) queryClient.setQueryData(key, { status: 200 });

    await refreshClientAfterSale(queryClient, "client-lucia");

    const stale = (key: readonly unknown[]) => queryClient.getQueryState(key)?.isInvalidated;
    expect(stale(keys.overview)).toBe(true);
    expect(stale(keys.sales)).toBe(true);
    expect(stale(keys.search)).toBe(true);
    expect(stale(keys.other)).toBe(false);
  });

  // Hoy and Clientas count the invoices to upload, also beside the sale on a tablet.
  it("marks the invoices to upload and the day's cash stale", async () => {
    const queryClient = new QueryClient();
    const invoices = getListStaffInvoicesQueryKey({ filter: "pending" });
    const cash = getGetTodayCashCloseQueryKey({ branchId: "branch-centro" });
    for (const key of [invoices, cash]) queryClient.setQueryData(key, { status: 200 });

    await refreshClientAfterSale(queryClient, "client-lucia");

    expect(queryClient.getQueryState(invoices)?.isInvalidated).toBe(true);
    expect(queryClient.getQueryState(cash)?.isInvalidated).toBe(true);
  });
});
