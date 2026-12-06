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
 * preview, with how far its upload got; a second tap while it runs starts nothing.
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
  ) => Promise<AttachedReceipt>;
}) {
  const attaching = useRef(false);
  const [receipt, setReceipt] = useState<AttachedReceipt | null>(null);
  const [upload, setUpload] = useState<Upload | null>(null);

  const attach = async () => {
    if (attaching.current) return;
    attaching.current = true;
    onStart();
    try {
      // Android re-encodes the photo for seconds (test session, item 5).
      let localUri = "";
      const picked = await pickReceipt({
        // Back from the picker before its photo arrives (Android copies it).
        onReturned: () => setUpload({ preparing: true }),
        onPicked: (uri) => {
          localUri = uri;
          setUpload({ localUri, progress: 0 });
        },
      });
      if (picked === null) return;
      const preview = localUri || picked.uri;
      const attached = await send(picked, (progress) => setUpload({ localUri: preview, progress }));
      setReceipt({ ...attached, localUri: preview });
    } catch (failure) {
      if (__DEV__) console.warn("receipt upload failed", failure);
      const code = failure instanceof Error ? failure.message : "";
      onError(uploadErrorCopy[code] ?? "No pudimos subir el comprobante. Inténtalo de nuevo.");
    } finally {
      attaching.current = false;
      setUpload(null);
    }
  };

  const rowState: ReceiptState =
    upload !== null ? { ...upload, status: "uploading" } : receiptStateOf(receipt, false);

  return {
    attach,
    receipt,
    remove: () => setReceipt(null),
    rowState,
    uploading: upload !== null,
  };
}
