import { useTransientNotice } from "@pilates/mobile-core";
import * as FileSystem from "expo-file-system/legacy";
import * as MediaLibrary from "expo-media-library/legacy";
import * as Sharing from "expo-sharing";
import { useState } from "react";

const kinds: Record<string, { extension: string; uti: string }> = {
  "image/jpeg": { extension: "jpg", uti: "public.jpeg" },
  "image/png": { extension: "png", uti: "public.png" },
  "image/webp": { extension: "webp", uti: "org.webmproject.webp" },
};
const savedVisibleMs = 8_000;
const saveFailed =
  "No pudimos guardar el QR. Permite que Emma Pilates Staff agregue fotos en Ajustes.";
const shareFailed = "No pudimos compartir el QR. Inténtalo de nuevo.";

/** Writes a `data:` image to the cache, where the library and the share sheet read it. */
async function writeQrFile(dataUri: string, staffMemberId: string) {
  const match = /^data:([^;,]+);base64,(.*)$/.exec(dataUri);
  if (match === null) return null;
  const [, type = "image/png", base64 = ""] = match;
  const kind = kinds[type] ?? { extension: "png", uti: "public.png" };
  const file = `${FileSystem.cacheDirectory}qr-de-cobro-${staffMemberId}.${kind.extension}`;
  await FileSystem.writeAsStringAsync(file, base64, { encoding: FileSystem.EncodingType.Base64 });
  return { file, type, uti: kind.uti };
}

/**
 * E-D36/E-D36f (inventory 3.19): «Guardar en fotos» adds her QR to the
 * library with add access only (as the client's «Guardar QR»: the app never
 * reads the photos), and «Compartir» hands it to the bank's app. Both modules
 * ship in native 1.5.0, so this is OTA-safe.
 */
export function useSalaryQrShare(uri: string | null, staffMemberId: string, title: string) {
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<true | undefined>(undefined);
  const [failure, setFailure] = useState<string | null>(null);
  const savedNotice = useTransientNotice(saved, savedVisibleMs, () => setSaved(undefined));

  const run = async (work: (dataUri: string) => Promise<void>) => {
    if (uri === null || busy) return;
    setBusy(true);
    setFailure(null);
    setSaved(undefined);
    try {
      await work(uri);
    } finally {
      setBusy(false);
    }
  };

  const save = () =>
    run(async (dataUri) => {
      try {
        const permission = await MediaLibrary.requestPermissionsAsync(true, ["photo"]);
        const written = permission.granted ? await writeQrFile(dataUri, staffMemberId) : null;
        if (written === null) throw new Error("qr_not_saved");
        await MediaLibrary.saveToLibraryAsync(written.file);
        setSaved(true);
      } catch {
        setFailure(saveFailed);
      }
    });

  const share = () =>
    run(async (dataUri) => {
      try {
        const written = await writeQrFile(dataUri, staffMemberId);
        if (written === null || !(await Sharing.isAvailableAsync())) {
          throw new Error("qr_not_shared");
        }
        await Sharing.shareAsync(written.file, {
          dialogTitle: title,
          mimeType: written.type,
          UTI: written.uti,
        });
      } catch {
        setFailure(shareFailed);
      }
    });

  return {
    busy,
    failure,
    saved: savedNotice !== null,
    save: () => void save(),
    share: () => void share(),
  };
}
