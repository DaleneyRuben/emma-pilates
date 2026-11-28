import { afterNextPaint, listenForReturn } from "@pilates/mobile-core";
import {
  createPendingUpload,
  finalizeUpload,
  getPutPendingUploadObjectUrl,
  getUploadStatus,
  type CreatePendingUploadDtoMediaType,
  type CreatePendingUploadDtoPurpose,
} from "@pilates/api-contracts";
import * as Crypto from "expo-crypto";
import * as FileSystem from "expo-file-system/legacy";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";

import {
  decodeBase64,
  encodeBase64,
  uploadMaxEdge,
  waitForUploadReady,
} from "@pilates/mobile-core";

// The Client app's upload protocol (UPL-001): pick from the library, convert
// what the API does not accept, then declare, put, finalize, and poll until
// the worker has rebuilt the image (ADR-0072, ADR-0073). Receipts and the
// profile photo share it; each attaches the READY asset in its own way.
export type PickedImage = {
  uri: string;
  mediaType: CreatePendingUploadDtoMediaType;
  bytes: Uint8Array<ArrayBuffer>;
};

export const idempotency = () => ({
  headers: { "idempotency-key": Crypto.randomUUID() },
});

// MOB-065: the system photo picker runs outside the app (PHPicker on iOS, the
// photo picker on Android), so no photo library permission is asked for.
// A profile photo asks for a smaller `maxEdge` (walkthrough n.º 14).
export async function pickImage({
  maxEdge = uploadMaxEdge,
  onPicked,
  onReturned,
}: {
  maxEdge?: number;
  /**
   * The picker's own uri, before the photo is re-encoded and read, which takes
   * seconds on Android (a `content://` uri there): enough to draw a preview.
   */
  onPicked?: (uri: string) => void;
  /**
   * The picker closed and the app is back, before its result arrives
   * (Android copies the photo first): time to say «Preparando foto…».
   */
  onReturned?: () => void;
} = {}): Promise<PickedImage | null> {
  const stopListening = listenForReturn(onReturned);
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    // The original, so the photo is encoded only once, by ensureAcceptedFormat.
    quality: 1,
  }).finally(stopListening);
  const asset = result.canceled ? undefined : result.assets[0];
  if (asset === undefined) return null;
  onPicked?.(asset.uri);
  // Its preview paints before the re-encode below holds the JS thread.
  if (onPicked !== undefined) await afterNextPaint();
  const { uri, mediaType } = await ensureAcceptedFormat(asset, maxEdge);
  const base64 = await FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  return { uri, mediaType, bytes: decodeBase64(base64) };
}

// UPL-003: the studio's readable receipt is 2048 px on its longest side
// (ADR-0073), so nothing larger is worth sending over a phone network. Every
// pick, whatever its format, is re-encoded once as JPEG at that size: a
// 12-megapixel photo or a PNG screenshot shrinks from megabytes to a few
// hundred kilobytes, and HEIC or an unknown type becomes an accepted format.
const uploadJpegQuality = 0.8;

async function ensureAcceptedFormat(
  asset: { uri: string; width?: number; height?: number },
  maxEdge: number,
): Promise<{ uri: string; mediaType: CreatePendingUploadDtoMediaType }> {
  const converted = await ImageManipulator.manipulateAsync(
    asset.uri,
    downscaleActions(asset, maxEdge),
    {
      compress: uploadJpegQuality,
      format: ImageManipulator.SaveFormat.JPEG,
    },
  );
  return { uri: converted.uri, mediaType: "image/jpeg" };
}

function downscaleActions(
  { width = 0, height = 0 }: { width?: number; height?: number },
  maxEdge: number,
) {
  if (Math.max(width, height) <= maxEdge) return [];
  return width >= height ? [{ resize: { width: maxEdge } }] : [{ resize: { height: maxEdge } }];
}

/**
 * How far an upload got, from 0 to 1, step by step: declared, sent, finalized,
 * ready (walkthrough n.º 7). React Native's fetch reports no byte progress.
 */
export type UploadProgress = (fraction: number) => void;

// Declares, uploads, finalizes, and waits until the worker has verified the
// image; resolves with the READY asset id.
export async function uploadImage(
  image: PickedImage,
  purpose: CreatePendingUploadDtoPurpose,
  fetcher: typeof globalThis.fetch,
  sleep?: (milliseconds: number) => Promise<void>,
  onProgress: UploadProgress = () => undefined,
): Promise<string> {
  // expo-crypto's native digest only accepts typed arrays, never a bare buffer.
  const digest = await Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, image.bytes);
  const declared = await createPendingUpload(
    {
      purpose,
      mediaType: image.mediaType,
      byteSize: image.bytes.byteLength,
      checksum: encodeBase64(new Uint8Array(digest)),
    },
    undefined,
    fetcher,
  );
  if (declared.status !== 201) throw new Error("upload_declaration_failed");
  const imageAssetId = declared.data.id;
  onProgress(0.1);

  const stored = await fetcher(getPutPendingUploadObjectUrl(imageAssetId), {
    method: "PUT",
    headers: { "Content-Type": image.mediaType },
    body: image.bytes.buffer.slice(
      image.bytes.byteOffset,
      image.bytes.byteOffset + image.bytes.byteLength,
    ) as ArrayBuffer,
  });
  if (!stored.ok) throw new Error("upload_failed");
  onProgress(0.7);

  const finalized = await finalizeUpload(imageAssetId, idempotency(), fetcher);
  if (finalized.status !== 202) throw new Error("upload_finalization_failed");
  onProgress(0.8);

  await waitForUploadReady(async () => {
    const status = await getUploadStatus(imageAssetId, undefined, fetcher);
    return status.status === 200 ? status.data.state : null;
  }, sleep);
  onProgress(0.95);

  return imageAssetId;
}
