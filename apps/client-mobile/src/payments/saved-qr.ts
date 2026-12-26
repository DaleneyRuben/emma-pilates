import { deviceStorage } from "@pilates/mobile-core";
import { useQuery, useQueryClient } from "@tanstack/react-query";

/**
 * That this phone already saved the QR for this purchase, or for this payment
 * to regularize (follow-up 361): back on the screen, she goes on from the
 * receipt. It only ever says so of the last one.
 */
const storageKey = "payment-qr-saved";
const queryKey = (id: string) => ["payment-qr-saved", id] as const;

export function useSavedQr(id: string) {
  const queryClient = useQueryClient();
  const saved = useQuery({
    enabled: id !== "",
    networkMode: "always",
    queryFn: async () => {
      try {
        return (await deviceStorage.getItem(storageKey)) === id;
      } catch {
        return false;
      }
    },
    queryKey: queryKey(id),
    staleTime: Infinity,
  });
  return {
    /** Read from the phone, or not to be read. */
    known: id === "" || !saved.isPending,
    remember: () => {
      queryClient.setQueryData(queryKey(id), true);
      void deviceStorage.setItem(storageKey, id).catch(() => undefined);
    },
    saved: saved.data === true,
  };
}
