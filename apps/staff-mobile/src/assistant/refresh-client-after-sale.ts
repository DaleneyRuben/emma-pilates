import type { QueryClient } from "@tanstack/react-query";

const clientsPath = "/api/v1/assistant/clients";

/**
 * Tester BUG5/5c: every sale path reads her again — the ficha (plan, «Pago por
 * confirmar»), «Ventas», her bookings and history, and the client search
 * beside it on a tablet — so nothing waits for her ficha to be reopened.
 */
export function refreshClientAfterSale(queryClient: QueryClient, clientId: string) {
  const own = `${clientsPath}/${clientId}`;
  return queryClient.invalidateQueries({
    predicate: ({ queryKey }) => {
      const [path] = queryKey;
      if (typeof path !== "string") return false;
      return path === clientsPath || path === own || path.startsWith(`${own}/`);
    },
  });
}
