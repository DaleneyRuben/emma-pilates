import { pickImage, uploadImage } from "../uploads/image-upload";
import type { FrontDeskReceipt, ReceiptSource } from "./front-desk-receipt-card";

/** The picked photo and how far its upload got (C10u). */
export type ReceiptUploading = (state: { localUri: string; progress: number }) => void;

/**
 * Photographs the Client's receipt, or picks it from the gallery, and uploads
 * it until READY, telling `onUploading` the photo and its progress from the
 * moment it is picked. Cancelled returns null. The caller submits the
 * pending transfer.
 */
export async function chooseTransferReceipt(
  fetcher: typeof globalThis.fetch,
  source: ReceiptSource,
  onUploading: ReceiptUploading = () => undefined,
): Promise<FrontDeskReceipt | null> {
  const picked = await pickImage({ camera: source === "camera" });
  if (picked === null) return null;
  onUploading({ localUri: picked.uri, progress: 0 });
  const imageAssetId = await uploadImage(picked, "transfer_receipt", fetcher, (progress) =>
    onUploading({ localUri: picked.uri, progress }),
  );
  return { imageAssetId };
}
