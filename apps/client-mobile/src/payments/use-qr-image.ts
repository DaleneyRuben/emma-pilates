import { getGetTransferQrImageUrl } from "@pilates/api-contracts";
import { encodeBase64 } from "@pilates/mobile-core";
import { useEffect, useState } from "react";

import { imageSizeFromBytes } from "./image-size";

// The studio QR is a backend-owned, authenticated image; it is loaded through
// the API fetcher and rendered inline instead of exposing a bucket URL. Its
// proportions come from its own header: Android does not measure a data URI.
export function useQrImage(fetcher: typeof globalThis.fetch): {
  failed: boolean;
  qr: { ratio: number; uri: string } | null;
  retry: () => void;
} {
  const [qr, setQr] = useState<{ ratio: number; uri: string } | null>(null);
  // Walkthrough n.º 71: a QR that cannot load says so and offers Reintentar.
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void Promise.resolve()
      .then(() => fetcher(getGetTransferQrImageUrl()))
      .then(async (response) => {
        if (!response.ok) throw new Error(`QR ${response.status}`);
        const bytes = new Uint8Array(await response.arrayBuffer());
        const type = response.headers.get("Content-Type") ?? "image/png";
        const size = imageSizeFromBytes(bytes);
        const ratio = size === null || size.height === 0 ? 1 : size.width / size.height;
        if (active) setQr({ ratio, uri: `data:${type};base64,${encodeBase64(bytes)}` });
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [attempt, fetcher]);

  return {
    failed,
    qr,
    retry: () => {
      setFailed(false);
      setAttempt((count) => count + 1);
    },
  };
}
