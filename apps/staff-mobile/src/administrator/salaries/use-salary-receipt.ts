import { useRef, useState } from "react";

import type { ReceiptUploadState } from "../../assistant/front-desk-receipt-card";
import { loadReceiptUpload } from "../../assistant/load-receipt-upload";
import { useStaffFetcher } from "../../staff-fetcher";

/**
 * The receipt on its way up: the picked photo and how far it got, or the
 * moment between the picker's return and its photo («Preparando foto…»).
 */
export type SalaryReceiptUploading = ReceiptUploadState;

const failed = "No pudimos subir el comprobante. Inténtalo de nuevo.";

/**
 * E-D32 → E-D33: the transfer receipt of a salary, picked from the gallery
 * and uploaded as `transfer_receipt` with the Assistant's «Registrar pago»
 * flow (finding 112: it is required to mark the salary paid). The attached
 * asset goes to `onAttached`, the salary's draft.
 */
export function useSalaryReceipt(onAttached: (assetId: string) => void) {
  const fetcher = useStaffFetcher();
  const [uploading, setUploading] = useState<SalaryReceiptUploading | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  // A second tap before the picker opens must not open a second one.
  const busy = useRef(false);

  const start = async () => {
    if (busy.current) return;
    busy.current = true;
    setFailure(null);
    try {
      const { chooseTransferReceipt } = await loadReceiptUpload();
      const receipt = await chooseTransferReceipt(fetcher, "library", setUploading);
      if (receipt !== null) onAttached(receipt.imageAssetId);
    } catch {
      setFailure(failed);
    } finally {
      busy.current = false;
      setUploading(null);
    }
  };

  return { failure, start: () => void start(), uploading };
}
