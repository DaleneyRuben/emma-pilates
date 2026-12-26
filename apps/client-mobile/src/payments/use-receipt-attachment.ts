import { useRef, useState } from "react";

import { pickReceipt, type AttachedReceipt, type PickedReceipt } from "./receipt-upload";
import { receiptStateOf, type ReceiptState } from "./receipt-row";

const uploadErrorCopy: Record<string, string> = {
  unsupported_media_type: "Elige una imagen JPEG, PNG o WebP.",
  upload_rejected: "No pudimos leer esa imagen. Prueba con otra captura.",
};

type Upload = { localUri: string; progress: number } | { preparing: true };

/**
 * A transfer receipt picked and uploaded for a form (C10b, C10u, follow-up
 * 331's «Regulariza tu pago»): the picked photo shows at once and stays the
 * preview, with how far its upload got; a second tap while it runs starts
 * nothing, and `remove` stops it.
 */
export function useReceiptAttachment({
  onError,
  onStart,
  upload: send,
}: {
  onError: (message: string) => void;
  onStart: () => void;
  /** Uploads the picked receipt and attaches it where the form needs it. */
  upload: (
    picked: PickedReceipt,
    onProgress: (progress: number) => void,
    /** Says she took the photo away meanwhile: nothing more may be attached. */
    stopped: () => boolean,
  ) => Promise<AttachedReceipt>;
}) {
  const running = useRef<{ stopped: boolean } | null>(null);
  const [receipt, setReceipt] = useState<AttachedReceipt | null>(null);
  const [upload, setUpload] = useState<Upload | null>(null);

  const attach = async () => {
    if (running.current !== null) return;
    const attempt = { stopped: false };
    running.current = attempt;
    const show = (shown: Upload) => {
      if (!attempt.stopped) setUpload(shown);
    };
    onStart();
    try {
      // Android re-encodes the photo for seconds (test session, item 5).
      let localUri = "";
      const picked = await pickReceipt({
        // Back from the picker before its photo arrives (Android copies it).
        onReturned: () => show({ preparing: true }),
        onPicked: (uri) => {
          localUri = uri;
          show({ localUri, progress: 0 });
        },
      });
      if (picked === null) return;
      const preview = localUri || picked.uri;
      const attached = await send(
        picked,
        (progress) => show({ localUri: preview, progress }),
        () => attempt.stopped,
      );
      if (!attempt.stopped) setReceipt({ ...attached, localUri: preview });
    } catch (failure) {
      if (attempt.stopped) return;
      if (__DEV__) console.warn("receipt upload failed", failure);
      const code = failure instanceof Error ? failure.message : "";
      onError(uploadErrorCopy[code] ?? "No pudimos subir el comprobante. Inténtalo de nuevo.");
    } finally {
      if (running.current === attempt) {
        running.current = null;
        setUpload(null);
      }
    }
  };

  const rowState: ReceiptState =
    upload !== null ? { ...upload, status: "uploading" } : receiptStateOf(receipt, false);

  return {
    attach,
    receipt,
    remove: () => {
      if (running.current !== null) running.current.stopped = true;
      running.current = null;
      setUpload(null);
      setReceipt(null);
    },
    rowState,
    uploading: upload !== null,
  };
}

/** The fetcher of one upload: stopped, it sends nothing more. */
export const stoppable =
  (fetcher: typeof globalThis.fetch, stopped: () => boolean): typeof globalThis.fetch =>
  (...request) =>
    stopped() ? Promise.reject(new Error("receipt_stopped")) : fetcher(...request);
