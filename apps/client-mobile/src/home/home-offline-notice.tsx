import { NoticeRow } from "@pilates/mobile-core";

/** Inicio on its last saved answers, while the phone is offline. */
export function HomeOfflineNotice() {
  return (
    <NoticeRow
      icon="wifi"
      message="Sin conexión. Mostrando lo último guardado."
      testID="home-offline-notice"
    />
  );
}
