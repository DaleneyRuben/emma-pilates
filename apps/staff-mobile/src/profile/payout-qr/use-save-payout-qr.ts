import {
  getGetOwnPayoutQrQueryKey,
  setOwnPayoutQr,
  type PayoutQrResultDto,
} from "@pilates/api-contracts";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import { useStaffFetcher } from "../../staff-fetcher";
import { loadImageUpload } from "../../uploads/load-image-upload";

type QueryData = { data: PayoutQrResultDto; status: number; headers: Headers };

/** E-M11: the picked image on its way up, and how far it got. */
export type PayoutQrUploading = { localUri: string; progress: number } | { preparing: true };

const saveFailed = "No pudimos guardar tu QR. Inténtalo de nuevo.";

/**
 * Owner, 2026-11-28 (E-M10, E-M11): the gallery opens straight away; the
 * chosen image uploads as `payout_qr` and becomes her QR, with no last valid
 * day. The screen's query takes the answer.
 */
export function useSavePayoutQr(onSaved: () => void) {
  const fetcher = useStaffFetcher();
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState<PayoutQrUploading | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  // A second tap before the state lands must not open a second picker.
  const busy = useRef(false);

  // The gallery's module loads with the screen, so the first pick shows at
  // once (test session, Android retest of #405).
  useEffect(() => {
    void loadImageUpload().catch(() => undefined);
  }, []);

  const start = async () => {
    if (busy.current) return;
    busy.current = true;
    setFailure(null);
    try {
      const { pickImage, uploadImage } = await loadImageUpload();
      // The picker's own image shows at once (Android re-encodes for seconds).
      let localUri = "";
      const picked = await pickImage({
        camera: false,
        // Back from the picker before its photo arrives (Android copies it).
        onReturned: () => setUploading({ preparing: true }),
        onPicked: (uri) => {
          localUri = uri;
          setUploading({ localUri, progress: 0 });
        },
      });
      if (picked === null) return;
      const imageAssetId = await uploadImage(picked, "payout_qr", fetcher, (progress) =>
        setUploading({ localUri: localUri || picked.uri, progress }),
      );
      const response = await setOwnPayoutQr(
        { imageAssetId },
        { headers: { "Content-Type": "application/json" } },
        fetcher,
      );
      if (response.status !== 200) throw new Error("payout_qr_not_saved");
      queryClient.setQueryData<QueryData>(getGetOwnPayoutQrQueryKey(), (old) =>
        old === undefined ? old : { ...old, status: 200, data: response.data },
      );
      void queryClient.invalidateQueries({ queryKey: getGetOwnPayoutQrQueryKey() });
      onSaved();
    } catch {
      setFailure(saveFailed);
    } finally {
      busy.current = false;
      setUploading(null);
    }
  };

  return { failure, start: () => void start(), uploading };
}
