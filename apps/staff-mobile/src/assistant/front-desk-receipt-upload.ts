import { pickImage, uploadImage } from "../uploads/image-upload";
import type {
  FrontDeskReceipt,
  ReceiptSource,
  ReceiptUploadState,
} from "./front-desk-receipt-card";

/** The picked photo and how far its upload got (C10u). */
export type ReceiptUploading = (state: ReceiptUploadState) => void;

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
  // The picker's own photo shows at once and stays the preview: re-encoding
  // it takes seconds on Android (test session, item 5).
  let localUri = "";
  const picked = await pickImage({
    camera: source === "camera",
    // Back from the picker before its photo arrives (Android copies it).
    onReturned: () => onUploading({ preparing: true }),
    onPicked: (uri) => {
      localUri = uri;
      onUploading({ localUri, progress: 0 });
    },
  });
  if (picked === null) return null;
  const imageAssetId = await uploadImage(picked, "transfer_receipt", fetcher, (progress) =>
    onUploading({ localUri: localUri || picked.uri, progress }),
  );
  return { imageAssetId };
}
