import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as FileSystem from "expo-file-system/legacy";
import { useEffect, useRef } from "react";

/**
 * The receipt photo she chose and has not sent (owner, 2026-12-23): it stays
 * on this phone until she sends it, removes it, closes the purchase, the
 * purchase ends or she signs out. The file is named after its purchase, so a
 * photo is never offered for another one, nor to another account.
 */
const folder = () => `${FileSystem.documentDirectory}unsent-receipt/`;
const fileOf = (purchaseIntentId: string) => `${folder()}${purchaseIntentId}.jpg`;

/** Copies the photo; without room for it she only has to choose it again. */
export async function keepReceipt(purchaseIntentId: string, uri: string): Promise<string | null> {
  try {
    await FileSystem.deleteAsync(folder(), { idempotent: true });
    await FileSystem.makeDirectoryAsync(folder(), { intermediates: true });
    await FileSystem.copyAsync({ from: uri, to: fileOf(purchaseIntentId) });
    return fileOf(purchaseIntentId);
  } catch {
    return null;
  }
}

export async function readKeptReceipt(purchaseIntentId: string): Promise<string | null> {
  try {
    const { exists } = await FileSystem.getInfoAsync(fileOf(purchaseIntentId));
    return exists ? fileOf(purchaseIntentId) : null;
  } catch {
    return null;
  }
}

export async function forgetReceipt(): Promise<void> {
  await FileSystem.deleteAsync(folder(), { idempotent: true }).catch(() => undefined);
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
    keep: async (uri: string) => {
      queryClient.setQueryData(keptReceiptKey(id), await keepReceipt(id, uri));
    },
    uri: kept.data ?? null,
  };
}
