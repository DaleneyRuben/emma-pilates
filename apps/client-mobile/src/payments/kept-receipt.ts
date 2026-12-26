import { useQuery, useQueryClient } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import * as FileSystem from "expo-file-system/legacy";
import { useEffect, useRef } from "react";

/**
 * The receipt photo she chose and has not sent (owner, 2026-12-23): it stays
 * on this phone until she sends it, removes it, closes the purchase, the
 * purchase ends or she signs out. The file is named after its purchase, so a
 * photo is never offered for another one, nor to another account; each photo
 * has a path of its own, because Android draws a known path from memory.
 */
const folder = () => `${FileSystem.documentDirectory}unsent-receipt/`;
const deletePhotos = () => FileSystem.deleteAsync(folder(), { idempotent: true });

// Counts how often the photo was forgotten, so that a slow upload or copy
// that ends afterwards leaves nothing behind.
let forgotten = 0;

/**
 * Called when she picks the photo; the answer keeps it once it is attached.
 * Without room for it she only has to choose it again.
 */
export function startKeeping(purchaseIntentId: string): (uri: string) => Promise<string | null> {
  const before = forgotten;
  return async (uri) => {
    if (forgotten !== before) return null;
    const file = `${folder()}${purchaseIntentId}-${randomUUID()}.jpg`;
    try {
      await deletePhotos();
      await FileSystem.makeDirectoryAsync(folder(), { intermediates: true });
      await FileSystem.copyAsync({ from: uri, to: file });
      if (forgotten === before) return file;
      await FileSystem.deleteAsync(file, { idempotent: true });
      return null;
    } catch {
      return null;
    }
  };
}

export async function readKeptReceipt(purchaseIntentId: string): Promise<string | null> {
  try {
    const files = await FileSystem.readDirectoryAsync(folder());
    const file = files.find((name) => name.startsWith(purchaseIntentId));
    return file === undefined ? null : `${folder()}${file}`;
  } catch {
    return null;
  }
}

export async function forgetReceipt(): Promise<void> {
  forgotten += 1;
  await deletePhotos().catch(() => undefined);
}

/**
 * Signed out, the photo leaves this phone. Face ID guarding a live session at
 * launch is not a sign-out: she comes back to her purchase.
 */
export function useForgetReceiptAtSignOut({
  locked,
  signedIn,
}: {
  locked: boolean;
  signedIn: boolean;
}): void {
  const wasSignedIn = useRef(false);
  useEffect(() => {
    if (!signedIn && (wasSignedIn.current || !locked)) void forgetReceipt();
    wasSignedIn.current = signedIn;
  }, [locked, signedIn]);
}

const keptReceiptKey = (purchaseIntentId: string) => ["kept-receipt", purchaseIntentId] as const;

/** The photo kept for this purchase, the same on Inicio and on the payment. */
export function useKeptReceipt(purchaseIntentId: string | undefined) {
  const queryClient = useQueryClient();
  const id = purchaseIntentId ?? "";
  const kept = useQuery({
    enabled: id !== "",
    networkMode: "always",
    queryFn: () => readKeptReceipt(id),
    queryKey: keptReceiptKey(id),
    staleTime: Infinity,
  });
  return {
    forget: async () => {
      queryClient.setQueryData(keptReceiptKey(id), null);
      await forgetReceipt();
    },
    /** When she picks a photo: the answer keeps it once it is attached. */
    start: () => {
      const keep = startKeeping(id);
      return async (uri: string) => {
        queryClient.setQueryData(keptReceiptKey(id), await keep(uri));
      };
    },
    uri: kept.data ?? null,
  };
}
