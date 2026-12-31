import { getGetTodayCashCloseQueryKey, getListStaffInvoicesQueryKey } from "@pilates/api-contracts";
import type { QueryClient } from "@tanstack/react-query";

const clientsPath = "/api/v1/assistant/clients";
/** What waits at the desk after a sale: its invoice to upload and the day's cash. */
const deskPaths: readonly string[] = [
  getListStaffInvoicesQueryKey()[0],
  getGetTodayCashCloseQueryKey()[0],
];

/**
 * Tester BUG5/5c: every sale path reads her again — the ficha (plan, «Pago por
 * confirmar»), «Ventas», her bookings and history, and the client search
 * beside it on a tablet — and what waits at the desk, so nothing waits for her ficha to be reopened.
 */
export function refreshClientAfterSale(queryClient: QueryClient, clientId: string) {
  const own = `${clientsPath}/${clientId}`;
  return queryClient.invalidateQueries({
    predicate: ({ queryKey }) => {
      const [path] = queryKey;
      if (typeof path !== "string") return false;
      if (deskPaths.includes(path)) return true;
      return path === clientsPath || path === own || path.startsWith(`${own}/`);
    },
  });
}
