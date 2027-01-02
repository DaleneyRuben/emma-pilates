import { BrandToast, NoticeRow } from "@pilates/mobile-core";

export const qrSaveFailure =
  "No pudimos guardar el QR. Permite que Emma Pilates Studio agregue fotos en Ajustes.";

/** After «Guardar QR» (C10q3, C10a2): the dark strip of every other notice. */
export function QrSavedNotice() {
  return <BrandToast brief inline testID="qr-saved-notice" title="QR guardado en tus fotos" />;
}

/** Saving was refused or failed: the one failure notice (C10a3, rule R07). */
export function QrSaveFailure() {
  return <NoticeRow danger message={qrSaveFailure} />;
}
